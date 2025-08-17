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

const db: { org: Org; members: Member[]; policy: Policy } = {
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
    // New: Organization endpoints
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

    // -------------------------------------------------------------------------
    // New: Members endpoints
    // -------------------------------------------------------------------------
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

    // -------------------------------------------------------------------------
    // New: Policy endpoints
    // -------------------------------------------------------------------------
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
    // Nothing matched
    // -------------------------------------------------------------------------
    return notFound();
  },
});

console.log(`Listening on http://localhost:${server.port} ...`);
