import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { customer, system, appliances, reportHtml } = await req.json();

    // Log the quote request
    console.log(`Solar quote request from ${customer.fullName} (${customer.email})`);

    // For now, return success - the PDF download works client-side
    // Email sending can be configured with an email service later
    return new Response(
      JSON.stringify({ 
        success: true, 
        message: "Quote processed successfully",
        customer: customer.fullName,
      }),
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
