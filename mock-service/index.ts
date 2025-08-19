import sgMail from '@sendgrid/mail';

sgMail.setApiKey(process.env.SENDGRID_API_KEY || '');

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------
const json = (payload: any, status = 200) => {
  return new Response(JSON.stringify(payload), {
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
    status,
  });
};

const notFound = () =>
  new Response('Not found', {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
    status: 400,
  });

// Small artificial delay to simulate network
const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Safely parse JSON body (returns null on error)
async function safeJson<T = any>(req: Request): Promise<T | null> {
  try {
    return (await req.json()) as T;
  } catch {
    return null;
  }
}

// -----------------------------------------------------------------------------
// In-memory DB (reset on server restart)
// -----------------------------------------------------------------------------
type Org = {
  id: string;
  name: string;
  slug: string;
  region: string;
  contact: { name: string; email: string };
  description: string;
};

type Member = {
  id: string;
  name: string;
  email: string;
  role: 'Owner' | 'Admin' | 'Member';
};

type Policy = {
  dataAccess: { externalSharing: boolean; embargoDays: number };
  privacy: { requireConsent: boolean; popiaCompliant: boolean };
  retention: { years: number };
  qc: { minCoverage: number; minPhred: number };
};

// Project flow types
type Project = {
  id: string;
  name: string;
  description: string;
  status: 'draft' | 'active' | 'archived';
  owner: string;
  createdAt: string;
  allowUploads: boolean;
  requireApproval: boolean;
  notifyOnUpload: boolean;
};

type Submission = {
  id: string;
  projectId: string;
  name: string;
  technology: string;
  createdAt: string;
  status: 'processing' | 'ready' | 'failed' | 'published';
};

type CaseRec = {
  id: string;
  projectId: string;
  patientId: string;
  age: number;
  gender: 'male' | 'female' | 'other';
  country: string;
  status: 'suspected' | 'confirmed' | 'recovered' | 'deceased';
  createdAt: string;
};

type Activity = {
  id: string;
  projectId: string;
  ts: string;
  actor: string;
  action: string;
  meta?: Record<string, any>;
};

const nowIso = () => new Date().toISOString();

const db: {
  org: Org;
  members: Member[];
  policy: Policy;
  projects: Project[];
  submissions: Submission[];
  cases: CaseRec[];
  activity: Activity[];
} = {
  org: {
    id: 'org_1',
    name: 'Global Health Initiative',
    slug: 'ghi',
    region: 'Global',
    contact: { name: 'Dr Jane Doe', email: 'jane.doe@example.org' },
    description: 'International collaboration on pathogen surveillance.',
  },
  members: [
    { id: 'u_1', name: 'Jane Doe', email: 'jane.doe@example.org', role: 'Owner' },
    { id: 'u_2', name: 'John Smith', email: 'john.smith@example.org', role: 'Admin' },
    { id: 'u_3', name: 'Alice Johnson', email: 'alice.j@example.org', role: 'Member' },
  ],
  policy: {
    dataAccess: { externalSharing: false, embargoDays: 0 },
    privacy: { requireConsent: true, popiaCompliant: true },
    retention: { years: 5 },
    qc: { minCoverage: 30, minPhred: 20 },
  },
  projects: [
    {
      id: 'proj_1',
      name: 'Cholera Surveillance 2025',
      description: 'National cholera genomic surveillance program.',
      status: 'active',
      owner: 'Dr Jane Doe',
      createdAt: nowIso(),
      allowUploads: true,
      requireApproval: true,
      notifyOnUpload: true,
    },
    {
      id: 'proj_2',
      name: 'COVID-19 Genomics Rollup',
      description: 'Aggregated SARS-CoV-2 sequencing project.',
      status: 'draft',
      owner: 'John Smith',
      createdAt: nowIso(),
      allowUploads: true,
      requireApproval: true,
      notifyOnUpload: true,
    },
  ],
  submissions: [
    {
      id: 'sub_1',
      projectId: 'proj_1',
      name: '2025-08-17_batch_A',
      technology: 'Illumina',
      createdAt: nowIso(),
      status: 'ready',
    },
    {
      id: 'sub_2',
      projectId: 'proj_1',
      name: '2025-08-16_batch_B',
      technology: 'Oxford Nanopore',
      createdAt: new Date(Date.now() - 86400000).toISOString(),
      status: 'processing',
    },
  ],
  cases: [
    {
      id: 'case_1',
      projectId: 'proj_1',
      patientId: 'P-1001',
      age: 34,
      gender: 'female',
      country: 'ZA',
      status: 'confirmed',
      createdAt: nowIso(),
    },
    {
      id: 'case_2',
      projectId: 'proj_1',
      patientId: 'P-1002',
      age: 55,
      gender: 'male',
      country: 'ZA',
      status: 'recovered',
      createdAt: nowIso(),
    },
  ],
  activity: [
    { id: 'act_1', projectId: 'proj_1', ts: nowIso(), actor: 'Jane Doe', action: 'created_project' },
    { id: 'act_2', projectId: 'proj_1', ts: nowIso(), actor: 'John Smith', action: 'uploaded_submission', meta: { submissionId: 'sub_1' } },
  ],
};

// -----------------------------------------------------------------------------
// Server
// -----------------------------------------------------------------------------
const server = Bun.serve({
  port: 3001,
  async fetch(req) {
    const url = new URL(req.url);

    // CORS preflight
    if (req.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        },
      });
    }

    // -------------------------------------------------------------------------
    // Existing login-related endpoints (retained)
    // -------------------------------------------------------------------------
    if (url.pathname === '/send-login-code' && req.method === 'GET') {
      const email = url.searchParams.get('email');
      if (!email) {
        return json({ error: 'Email is required' }, 400);
      }

      try {
        const loginCode = String(Math.floor(100000 + Math.random() * 900000));
        const emailTemplate = await Bun.file('../mailers/html/login.html').text();
        const emailBody = emailTemplate.replace('{login_code}', loginCode);

        const msg = {
          to: email,
          from: 'no-reply@agari.mlab.cx',
          subject: 'Your AGARI login code',
          html: emailBody,
        };

        await sgMail.send(msg);
        return json({ success: true, message: 'Login code sent' });
      } catch (error) {
        console.error(error);
        return json({ error: 'Failed to send login code' }, 500);
      }
    }

    if (url.pathname === '/check-otp' && req.method === 'GET') {
      const otp = url.searchParams.get('otp');
      if (!otp) {
        return json({ error: 'OTP is required' }, 400);
      }

      await delay(2000);

      if (otp === '123456') {
        return json({ success: true });
      } else if (otp === '000000') {
        return json({ error: 'OTP has expired' }, 400);
      } else {
        return json({ error: 'Invalid OTP' }, 400);
      }
    }

    if (url.pathname === '/create-account' && req.method === 'POST') {
      await delay(2000);
      return json({ success: true });
    }

    if (url.pathname === '/accept-terms' && req.method === 'POST') {
      await delay(2000);
      return json({ success: true });
    }

    // -------------------------------------------------------------------------
    // Organization endpoints
    // -------------------------------------------------------------------------
    if (url.pathname === '/org' && req.method === 'GET') {
      await delay(400);
      return json(db.org);
    }

    if (url.pathname === '/org' && req.method === 'PATCH') {
      const body = await safeJson<Partial<Org>>(req);
      if (!body) return json({ error: 'Invalid JSON body' }, 400);

      // Merge top-level and nested contact
      db.org = {
        ...db.org,
        ...body,
        contact: { ...db.org.contact, ...(body.contact || {}) },
      };

      await delay(600);
      return json(db.org);
    }

    // Members endpoints
    if (url.pathname === '/org/members' && req.method === 'GET') {
      await delay(400);
      return json({ members: db.members });
    }

    if (url.pathname === '/org/members/invite' && req.method === 'POST') {
      const body = await safeJson<{ emails?: string[]; role?: Member['role'] }>(req);
      if (!body || !Array.isArray(body.emails) || !body.role) {
        return json({ error: 'Invalid payload. Expect { emails: string[], role: "Admin" | "Member" }' }, 400);
      }

      const emails = [...new Set(body.emails.map((e) => String(e).trim().toLowerCase()).filter(Boolean))];
      if (emails.length === 0) return json({ error: 'No valid emails supplied' }, 400);
      if (!['Admin', 'Member'].includes(body.role)) return json({ error: 'Invalid role' }, 400);

      try {
        // Strict mode: all emails must succeed or the call fails
        const sends = emails.map(async (email) => {
          const html = `
            <p>You have been invited to AGARI as <strong>${body.role}</strong> in ${db.org.name}.</p>
            <p>Please login to get started.</p>
          `;
          const msg = {
            to: email,
            from: 'no-reply@agari.mlab.cx',
            subject: 'Your AGARI invitation',
            html,
          };
          await sgMail.send(msg);
        });
        await Promise.all(sends);

        // Add invited members to DB (create placeholder names when unknown)
        emails.forEach((email) => {
          const exists = db.members.some((m) => m.email.toLowerCase() === email.toLowerCase());
          if (!exists) {
            const id = `u_${Math.random().toString(36).slice(2, 8)}`;
            const nameFromEmail = email.split('@')[0].replace(/[._-]+/g, ' ');
            db.members.push({
              id,
              name: nameFromEmail ? nameFromEmail.replace(/\b\w/g, (c) => c.toUpperCase()) : email,
              email,
              role: body.role as Member['role'],
            });
          }
        });

        await delay(800);
        return json({ success: true, invited: emails });
      } catch (error) {
        console.error(error);
        return json({ error: 'Failed to send one or more invites' }, 500);
      }
    }

    // PATCH /org/members/:id/role
    if (req.method === 'PATCH' && url.pathname.startsWith('/org/members/') && url.pathname.endsWith('/role')) {
      const parts = url.pathname.split('/'); // ["", "org", "members", ":id", "role"]
      const memberId = parts[3];
      const body = await safeJson<{ role?: Member['role'] }>(req);
      if (!body || !body.role || !['Owner', 'Admin', 'Member'].includes(body.role)) {
        return json({ error: 'Invalid payload. Expect { role: "Owner" | "Admin" | "Member" }' }, 400);
      }

      const member = db.members.find((m) => m.id === memberId);
      if (!member) return json({ error: 'Member not found' }, 404);

      member.role = body.role;
      await delay(400);
      return json(member);
    }

    // DELETE /org/members/:id
    if (req.method === 'DELETE' && url.pathname.startsWith('/org/members/')) {
      const parts = url.pathname.split('/'); // ["", "org", "members", ":id"]
      const memberId = parts[3];
      const before = db.members.length;
      db.members = db.members.filter((m) => m.id !== memberId);
      const removed = before !== db.members.length;
      await delay(300);
      return removed ? json({ success: true }) : json({ error: 'Member not found' }, 404);
    }

    // Policy endpoints
    if (url.pathname === '/org/policy' && req.method === 'GET') {
      await delay(400);
      return json(db.policy);
    }

    if (url.pathname === '/org/policy' && req.method === 'PATCH') {
      const body = await safeJson<Partial<Policy>>(req);
      if (!body) return json({ error: 'Invalid JSON body' }, 400);

      // Deep-ish merge for known nested props
      db.policy = {
        ...db.policy,
        ...body,
        dataAccess: { ...db.policy.dataAccess, ...(body as any).dataAccess },
        privacy: { ...db.policy.privacy, ...(body as any).privacy },
        retention: { ...db.policy.retention, ...(body as any).retention },
        qc: { ...db.policy.qc, ...(body as any).qc },
      };

      await delay(600);
      return json(db.policy);
    }

    // -------------------------------------------------------------------------
    // Projects endpoints
    // -------------------------------------------------------------------------

    // GET /projects
    if (url.pathname === '/projects' && req.method === 'GET') {
      await delay(300);
      return json({ projects: db.projects });
    }

    // GET /projects/:id
    if (req.method === 'GET' && url.pathname.startsWith('/projects/')) {
      const parts = url.pathname.split('/'); // ["", "projects", ":id", ...]
      const projId = parts[2];
      if (parts.length === 3) {
        const proj = db.projects.find((p) => p.id === projId);
        if (!proj) return json({ error: 'Project not found' }, 404);
        await delay(300);
        return json(proj);
      }
    }

    // PATCH /projects/:id
    if (req.method === 'PATCH' && url.pathname.startsWith('/projects/')) {
      const parts = url.pathname.split('/'); // ["", "projects", ":id", ...]
      const projId = parts[2];
      if (parts.length === 3) {
        const body = await safeJson<Partial<Project>>(req);
        if (!body) return json({ error: 'Invalid JSON body' }, 400);
        const proj = db.projects.find((p) => p.id === projId);
        if (!proj) return json({ error: 'Project not found' }, 404);
        Object.assign(proj, body);
        db.activity.push({
          id: `act_${Math.random().toString(36).slice(2, 8)}`,
          projectId: projId,
          ts: nowIso(),
          actor: 'system',
          action: 'updated_project',
          meta: body as any,
        });
        await delay(500);
        return json(proj);
      }
    }

    // GET /projects/:id/submissions
    if (req.method === 'GET' && url.pathname.startsWith('/projects/') && url.pathname.endsWith('/submissions')) {
      const parts = url.pathname.split('/'); // ["", "projects", ":id", "submissions"]
      const projId = parts[2];
      const rows = db.submissions.filter((s) => s.projectId === projId);
      await delay(400);
      return json({ submissions: rows });
    }

    // POST /projects/:id/submissions
    if (req.method === 'POST' && url.pathname.startsWith('/projects/') && url.pathname.endsWith('/submissions')) {
      const parts = url.pathname.split('/'); // ["", "projects", ":id", "submissions"]
      const projId = parts[2];
      const body = await safeJson<{ name?: string; notes?: string; technology?: string }>(req);
      if (!body?.name || !body?.technology) {
        return json({ error: 'Missing name or technology' }, 400);
      }
      const id = `sub_${Math.random().toString(36).slice(2, 8)}`;
      const sub: Submission = {
        id,
        projectId: projId,
        name: body.name,
        technology: body.technology,
        createdAt: nowIso(),
        status: 'processing',
      };
      db.submissions.push(sub);
      db.activity.push({
        id: `act_${Math.random().toString(36).slice(2, 8)}`,
        projectId: projId,
        ts: nowIso(),
        actor: 'system',
        action: 'uploaded_submission',
        meta: { submissionId: id },
      });
      await delay(800);
      return json({ success: true, submission: sub });
    }

    // GET /projects/:id/cases
    if (req.method === 'GET' && url.pathname.startsWith('/projects/') && url.pathname.endsWith('/cases')) {
      const parts = url.pathname.split('/'); // ["", "projects", ":id", "cases"]
      const projId = parts[2];
      const rows = db.cases.filter((c) => c.projectId === projId);
      await delay(400);
      return json({ cases: rows });
    }

    // GET /projects/:id/log
    if (req.method === 'GET' && url.pathname.startsWith('/projects/') && url.pathname.endsWith('/log')) {
      const parts = url.pathname.split('/'); // ["", "projects", ":id", "log"]
      const projId = parts[2];
      const rows = db.activity
        .filter((a) => a.projectId === projId)
        .sort((a, b) => (a.ts < b.ts ? 1 : -1));
      await delay(300);
      return json({ activity: rows });
    }

    // Optional details helpers for dialogs
    // GET /projects/:id/submissions/:sid/details/download
    if (req.method === 'GET' && /\/projects\/[^/]+\/submissions\/[^/]+\/details\/download$/.test(url.pathname)) {
      const parts = url.pathname.split('/'); // ["", "projects", ":id", "submissions", ":sid", "details", "download"]
      const sid = parts[4];
      const sub = db.submissions.find((s) => s.id === sid);
      if (!sub) return json({ error: 'Submission not found' }, 404);
      await delay(300);
      return json({
        id: sid,
        files: [
          { name: `${sub.name}.fastq.gz`, size: 12_345_678 },
          { name: `${sub.name}_metadata.json`, size: 1_234 },
        ],
      });
    }

    // GET /projects/:id/submissions/:sid/details/published
    if (req.method === 'GET' && /\/projects\/[^/]+\/submissions\/[^/]+\/details\/published$/.test(url.pathname)) {
      const parts = url.pathname.split('/'); // ["", "projects", ":id", "submissions", ":sid", "details", "published"]
      const sid = parts[4];
      const sub = db.submissions.find((s) => s.id === sid);
      if (!sub) return json({ error: 'Submission not found' }, 404);
      await delay(300);
      return json({
        id: sid,
        accession: `PRJ${sid.toUpperCase()}`,
        url: 'https://example.org/repository/record/' + sid,
        publishedAt: nowIso(),
      });
    }

    // GET /projects/:id/submissions/:sid/data
    if (req.method === 'GET' && /\/projects\/[^/]+\/submissions\/[^/]+\/data$/.test(url.pathname)) {
      const parts = url.pathname.split('/'); // ["", "projects", ":id", "submissions", ":sid", "data"]
      const sid = parts[4];
      const sub = db.submissions.find((s) => s.id === sid);
      if (!sub) return json({ error: 'Submission not found' }, 404);
      await delay(300);
      return json({
        id: sid,
        preview: {
          reads: 1250000,
          gc: 48.2,
          coverage: 36.7,
          n50: 14500,
        },
      });
    }

    // -------------------------------------------------------------------------
    // Nothing matched
    // -------------------------------------------------------------------------
    return notFound();
  },
});

console.log(`Listening on http://localhost:${server.port} ...`);
