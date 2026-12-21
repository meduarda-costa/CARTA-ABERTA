
const COOKIE_NAME = "reino_session";
const SESSION_DURATION = 7 * 24 * 60 * 60;

function base64url(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

async function sign(value, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(value)
  );

  return base64url(signature);
}

async function createSession(secret) {
  const expires = Math.floor(Date.now() / 1000) + SESSION_DURATION;
  const signature = await sign(String(expires), secret);

  return `${expires}.${signature}`;
}

async function validSession(token, secret) {
  if (!token || !secret) return false;

  const [expiresText, receivedSignature] = token.split(".");
  const expires = Number(expiresText);

  if (
    !Number.isSafeInteger(expires) ||
    expires <= Math.floor(Date.now() / 1000) ||
    !receivedSignature
  ) {
    return false;
  }

  const expectedSignature = await sign(expiresText, secret);

  return receivedSignature === expectedSignature;
}

function loginPage(error = false) {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Correspondência Real</title>
<style>
* { box-sizing: border-box; }
body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;
  background: #21191c;
  font-family: Georgia, serif;
  color: #49352d;
}
.card {
  width: min(100%, 390px);
  padding: 42px 30px;
  text-align: center;
  background: #f3e8d4;
  border: 1px solid #b99a58;
  box-shadow: 0 12px 40px #0008;
}
.crown { font-size: 36px; color: #a78a50; }
h1 { font-size: 22px; font-weight: normal; letter-spacing: 3px; }
p { line-height: 1.6; }
input {
  width: 100%;
  padding: 13px;
  margin: 14px 0;
  border: 1px solid #b99a58;
  background: #fffaf0;
  font-size: 16px;
}
button {
  width: 100%;
  padding: 13px;
  border: 1px solid #b99a58;
  background: #722432;
  color: #fff5e6;
  font-size: 16px;
  cursor: pointer;
}
.error { color: #a32636; font-size: 14px; }
</style>
</head>
<body>
<main class="card">
  <div class="crown">♛</div>
  <h1>ACESSO À CORRESPONDÊNCIA</h1>
  <p>Esta mensagem é reservada.<br>Informe a senha para abrir o comunicado real.</p>
  ${error ? '<p class="error">Senha incorreta. Tente novamente.</p>' : ""}
  <form method="POST" action="/__login">
    <input
      type="password"
      name="password"
      placeholder="Digite a senha"
      autocomplete="current-password"
      required
      autofocus
    >
    <button type="submit">Desbloquear correspondência</button>
  </form>
</main>
</body>
</html>`;
}

function htmlResponse(html, status = 200) {
  return new Response(html, {
    status,
    headers: {
      "Content-Type": "text/html; charset=UTF-8",
      "Cache-Control": "no-store"
    }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (!env.ACCESS_PASSWORD || !env.SESSION_SECRET) {
      return new Response("Configuração de acesso incompleta.", {
        status: 503
      });
    }

    if (url.pathname === "/__login" && request.method === "POST") {
      const origin = request.headers.get("Origin");

      if (origin !== url.origin) {
        return new Response("Requisição não autorizada.", {
          status: 403
        });
      }

      const form = await request.formData();
      const password = form.get("password");

      if (
        typeof password !== "string" ||
        password !== env.ACCESS_PASSWORD
      ) {
        return htmlResponse(loginPage(true), 401);
      }

      const session = await createSession(env.SESSION_SECRET);

      return new Response(null, {
        status: 303,
        headers: {
          "Location": "/",
          "Set-Cookie":
            `${COOKIE_NAME}=${session}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${SESSION_DURATION}`,
          "Cache-Control": "no-store"
        }
      });
    }

    if (url.pathname === "/__logout") {
      return new Response(null, {
        status: 303,
        headers: {
          "Location": "/",
          "Set-Cookie":
            `${COOKIE_NAME}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`,
          "Cache-Control": "no-store"
        }
      });
    }

    const cookies = request.headers.get("Cookie") || "";
    const sessionCookie = cookies
      .split(";")
      .map(value => value.trim())
      .find(value => value.startsWith(`${COOKIE_NAME}=`));

    const token = sessionCookie
      ? sessionCookie.substring(COOKIE_NAME.length + 1)
      : "";

    const authorized = await validSession(
      token,
      env.SESSION_SECRET
    );

    if (!authorized) {
      return htmlResponse(loginPage());
    }

    return env.ASSETS.fetch(request);
  }
};
