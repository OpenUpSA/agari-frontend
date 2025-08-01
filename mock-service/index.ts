import sgMail from '@sendgrid/mail';

sgMail.setApiKey(process.env.SENDGRID_API_KEY || '');

const json = (payload: any, status = 200) => {
  return new Response(JSON.stringify(payload), {
    headers: { 
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
    status,
  });
};

const server = Bun.serve({
  port: 3001,
  async fetch(req) {
    const url = new URL(req.url);

    if (req.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        },
      });
    }

    if (url.pathname === '/send-login-code') {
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

    if (url.pathname === '/check-otp') {
      const otp = url.searchParams.get('otp');
      if (!otp) {
        return json({ error: 'OTP is required' }, 400);
      }

      // Add 2 second delay
      await new Promise(resolve => setTimeout(resolve, 2000));

      if (otp === '123456') {
        return json({ success: true });
      } else if (otp === '000000') {
        return json({ error: 'OTP has expired' }, 400);
      } else {
        return json({ error: 'Invalid OTP' }, 400);
      }
    }

    if (url.pathname === '/create-account' && req.method === 'POST') {
      // Add 2 second delay
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      return json({ success: true });
    }

    if (url.pathname === '/accept-terms' && req.method === 'POST') {
      // Add 2 second delay
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      return json({ success: true });
    }

    return new Response("Not found", {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
      status: 400
    });
  },
});

console.log(`Listening on http://localhost:${server.port} ...`);
