import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

const NOTIFY_EMAIL = "ceejaysolar@gmail.com";

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { name, email, phone, city, message } = await req.json();

    if (!name || !email) {
      return new Response(
        JSON.stringify({ error: "Name and email are required" }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Send email notification via Lovable's email API
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");

    if (LOVABLE_API_KEY && SUPABASE_URL) {
      const emailHtml = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #0A192F, #112240); padding: 30px; border-radius: 12px 12px 0 0;">
            <h1 style="color: #64FFDA; margin: 0; font-size: 24px;">🌞 New Quote Request</h1>
            <p style="color: #8892B0; margin: 8px 0 0;">CeeJay Solar - Contact Form Submission</p>
          </div>
          <div style="background: #ffffff; padding: 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr style="border-bottom: 1px solid #f0f0f0;">
                <td style="padding: 12px 0; color: #64748b; font-weight: 600; width: 120px;">Name</td>
                <td style="padding: 12px 0; color: #1e293b;">${name}</td>
              </tr>
              <tr style="border-bottom: 1px solid #f0f0f0;">
                <td style="padding: 12px 0; color: #64748b; font-weight: 600;">Email</td>
                <td style="padding: 12px 0; color: #1e293b;"><a href="mailto:${email}" style="color: #0ea5e9;">${email}</a></td>
              </tr>
              ${phone ? `<tr style="border-bottom: 1px solid #f0f0f0;">
                <td style="padding: 12px 0; color: #64748b; font-weight: 600;">Phone</td>
                <td style="padding: 12px 0; color: #1e293b;"><a href="tel:${phone}" style="color: #0ea5e9;">${phone}</a></td>
              </tr>` : ''}
              ${city ? `<tr style="border-bottom: 1px solid #f0f0f0;">
                <td style="padding: 12px 0; color: #64748b; font-weight: 600;">City</td>
                <td style="padding: 12px 0; color: #1e293b;">${city}</td>
              </tr>` : ''}
              ${message ? `<tr>
                <td style="padding: 12px 0; color: #64748b; font-weight: 600; vertical-align: top;">Message</td>
                <td style="padding: 12px 0; color: #1e293b;">${message}</td>
              </tr>` : ''}
            </table>
            <div style="margin-top: 24px; padding: 16px; background: #f8fafc; border-radius: 8px;">
              <p style="margin: 0; font-size: 13px; color: #64748b;">Reply directly to this email or contact the customer at the details above.</p>
            </div>
          </div>
        </div>
      `;

      try {
        const callbackUrl = `${SUPABASE_URL}/functions/v1/send-contact-email`;
        const response = await fetch("https://api.lovable.dev/v1/emails/send", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${LOVABLE_API_KEY}`,
          },
          body: JSON.stringify({
            to: NOTIFY_EMAIL,
            subject: `New Solar Quote Request from ${name}`,
            html: emailHtml,
            replyTo: email,
          }),
        });

        if (!response.ok) {
          console.error("Email send failed:", await response.text());
        } else {
          console.log(`Email notification sent to ${NOTIFY_EMAIL} for inquiry from ${name}`);
        }
      } catch (emailErr) {
        console.error("Email send error:", emailErr);
        // Don't fail the request if email fails - the inquiry is already saved in DB
      }
    }

    return new Response(
      JSON.stringify({ success: true }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
