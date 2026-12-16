const EMAIL = 'justkalesh@gmail.com';

// Returns 'sent', 'failed', or 'unknown' when the reply can't be read
async function send(form) {
  let response;
  try {
    response = await fetch(form.action, {
      method: 'POST',
      body: new URLSearchParams(new FormData(form)),
    });
  } catch {
    // Offline, or the Google script replied without a readable response.
    // The message may or may not have arrived, so don't claim either.
    return 'unknown';
  }

  if (!response.ok) return 'failed';

  const text = await response.text();
  try {
    const reply = JSON.parse(text);
    const status = String(reply.result ?? reply.status ?? '').toLowerCase();
    return reply.error || reply.success === false || status === 'error' ? 'failed' : 'sent';
  } catch {
    // Apps Script reports its own crashes as an HTML page with status 200
    return /^\s*</.test(text) ? 'failed' : 'sent';
  }
}

export function initContactForm() {
  const form = document.getElementById('contact-form');
  if (!form || form.dataset.bound) return;
  form.dataset.bound = 'true';

  const btn = form.querySelector('#contact-submit');
  const status = form.querySelector('#contact-status');
  const label = btn.textContent;

  const showEmailFallback = (message) => {
    const link = document.createElement('a');
    link.href = `mailto:${EMAIL}`;
    link.className = 'font-bold text-primary underline';
    link.textContent = EMAIL;
    status.replaceChildren(`${message} You can also email me at `, link, '.');
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    btn.textContent = 'Sending... ⏳';
    btn.disabled = true;
    btn.style.opacity = '0.7';
    status.replaceChildren();

    const result = await send(form);

    btn.textContent = label;
    btn.disabled = false;
    btn.style.opacity = '';

    if (result === 'sent') {
      form.reset();
      status.textContent = "Message sent! ✅ I'll get back to you soon.";
    } else if (result === 'failed') {
      showEmailFallback("Your message wasn't sent. ❌ Please try again.");
    } else {
      showEmailFallback("I couldn't confirm that your message arrived.");
    }
  });
}
