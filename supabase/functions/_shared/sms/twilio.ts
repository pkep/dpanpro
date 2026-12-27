/**
 * Shared Twilio SMS Sender
 * Centralizes phone formatting and Twilio API calls.
 */

/**
 * Format a French phone number to international format (+33...)
 */
export function formatPhoneNumber(phone: string): string {
  let cleaned = phone.replace(/[\s\-\.()/]/g, "");
  if (cleaned.startsWith("00")) {
    cleaned = "+" + cleaned.substring(2);
  } else if (cleaned.startsWith("0")) {
    cleaned = "+33" + cleaned.substring(1);
  } else if (!cleaned.startsWith("+")) {
    cleaned = cleaned.startsWith("33") && cleaned.length === 11
      ? "+" + cleaned
      : "+33" + cleaned;
  }
  return cleaned;
}

/**
 * Send an MMS via Twilio with an image (QR code).
 * Uses MediaUrl to attach the QR code image to the message.
 * @param to - Recipient phone number (will be auto-formatted)
 * @param message - MMS body text
 * @param mediaUrl - URL of the image to attach (QR code)
 * @param logPrefix - Optional prefix for console logs
 * @returns true if sent successfully
 */
export async function sendMMS(to: string, message: string, mediaUrl: string, logPrefix = "[MMS]"): Promise<boolean> {
  const accountSid = Deno.env.get("TWILIO_ACCOUNT_SID");
  const authToken = Deno.env.get("TWILIO_AUTH_TOKEN");
  const messagingSid = Deno.env.get("TWILIO_MESSAGING_SID");
  const fromNumber = Deno.env.get("TWILIO_PHONE_NUMBER") || Deno.env.get("TWILIO_FROM_NUMBER");

  if (!accountSid || !authToken || (!messagingSid && !fromNumber)) {
    console.log(`${logPrefix} Twilio credentials not configured (TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN / TWILIO_MESSAGING_SID ou TWILIO_PHONE_NUMBER)`);
    return false;
  }

  const formattedTo = formatPhoneNumber(to);
  console.log(`${logPrefix} Sending MMS to: ${formattedTo} with media: ${mediaUrl}`);

  try {
    const credentials = btoa(`${accountSid}:${authToken}`);
    const params = new URLSearchParams({
      To: formattedTo,
      Body: message,
      MediaUrl: mediaUrl,
    });
    if (messagingSid) params.set("MessagingServiceSid", messagingSid);
    else params.set("From", fromNumber!);
    const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${credentials}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params,
    });

    const result = await response.json();

    if (response.ok) {
      console.log(`${logPrefix} MMS sent successfully: ${result.sid}`);
      return true;
    } else {
      console.error(`${logPrefix} Twilio error:`, result);
      return false;
    }
  } catch (error) {
    console.error(`${logPrefix} Error sending MMS:`, error);
    return false;
  }
}

/**
 * Send an SMS via Twilio.
 * Automatically reads TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER from env.
 * @param to - Recipient phone number (will be auto-formatted)
 * @param message - SMS body text
 * @param logPrefix - Optional prefix for console logs (e.g. "[MyFunction]")
 * @returns true if sent successfully
 */
export async function sendSMS(to: string, message: string, logPrefix = "[SMS]"): Promise<boolean> {
  const accountSid = Deno.env.get("TWILIO_ACCOUNT_SID");
  const authToken = Deno.env.get("TWILIO_AUTH_TOKEN");
  const messagingSid = Deno.env.get("TWILIO_MESSAGING_SID");
  const fromNumber = Deno.env.get("TWILIO_PHONE_NUMBER") || Deno.env.get("TWILIO_FROM_NUMBER");

  if (!accountSid || !authToken || (!messagingSid && !fromNumber)) {
    console.log(`${logPrefix} Twilio credentials not configured (TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN / TWILIO_MESSAGING_SID ou TWILIO_PHONE_NUMBER)`);
    return false;
  }

  const formattedTo = formatPhoneNumber(to);
  console.log(`${logPrefix} Sending SMS to: ${formattedTo}`);

  try {
    const credentials = btoa(`${accountSid}:${authToken}`);
    const params = new URLSearchParams({
      To: formattedTo,
      Body: message,
    });
    if (messagingSid) params.set("MessagingServiceSid", messagingSid);
    else params.set("From", fromNumber!);
    const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${credentials}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params,
    });

    const result = await response.json();

    if (response.ok) {
      console.log(`${logPrefix} SMS sent successfully: ${result.sid}`);
      return true;
    } else {
      console.error(`${logPrefix} Twilio error:`, result);
      return false;
    }
  } catch (error) {
    console.error(`${logPrefix} Error sending SMS:`, error);
    return false;
  }
}
