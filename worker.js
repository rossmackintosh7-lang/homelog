const headers = {
  "content-type": "application/json; charset=utf-8",
  "access-control-allow-origin": "https://homelog.rossmackintosh7.workers.dev",
  "access-control-allow-headers": "content-type",
  "access-control-allow-methods": "GET,POST,DELETE,PUT,OPTIONS",
  "access-control-allow-credentials": "true",
};
const json = (d, s = 200) =>
  new Response(JSON.stringify(d), { status: s, headers });
const id = (p) => `${p}-${crypto.randomUUID()}`;
const enc = new TextEncoder();
async function digest(value) {
  return [
    ...new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(value))),
  ]
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
}
async function hashPassword(password, salt) {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: enc.encode(salt),
      iterations: 100000,
      hash: "SHA-256",
    },
    key,
    256,
  );
  return [...new Uint8Array(bits)]
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
}
async function auth(request, env) {
  const raw = request.headers
    .get("cookie")
    ?.match(/homelog_session=([^;]+)/)?.[1];
  if (!raw) return null;
  const token = await digest(raw);
  const row = await env.DB.prepare(
    "SELECT users.id,users.workspace_id,users.name,users.email,users.role,users.active,sessions.expires_at FROM sessions JOIN users ON users.id=sessions.user_id WHERE sessions.token_hash=? AND sessions.revoked_at IS NULL",
  )
    .bind(token)
    .first();
  return row && row.active && row.expires_at > Date.now() ? row : null;
}
function setCookie(token, maxAge) {
  return `homelog_session=${token}; Max-Age=${maxAge}; Path=/; HttpOnly; Secure; SameSite=Lax`;
}
function decodeBase32(value) {
  const a = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "",
    out = [];
  for (const c of value.replace(/=+$/, "").toUpperCase())
    bits += a.indexOf(c).toString(2).padStart(5, "0");
  for (let i = 0; i + 8 <= bits.length; i += 8)
    out.push(parseInt(bits.slice(i, i + 8), 2));
  return new Uint8Array(out);
}
async function totp(secret, counter = Math.floor(Date.now() / 30000)) {
  const key = await crypto.subtle.importKey(
    "raw",
    decodeBase32(secret),
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["sign"],
  );
  const buf = new ArrayBuffer(8),
    view = new DataView(buf);
  view.setUint32(4, counter);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, buf));
  const o = mac[19] & 15;
  const n =
    ((mac[o] & 127) << 24) |
    (mac[o + 1] << 16) |
    (mac[o + 2] << 8) |
    mac[o + 3];
  return String(n % 1000000).padStart(6, "0");
}
async function validTotp(secret, code) {
  for (let i = -1; i <= 1; i++)
    if (
      (await totp(secret, Math.floor(Date.now() / 30000) + i)) === String(code)
    )
      return true;
  return false;
}
async function publicAuth(url, request, env) {
  if (url.pathname === "/api/auth/me")
    return json({ user: await auth(request, env) });
  if (url.pathname === "/api/auth/logout" && request.method === "POST") {
    const raw = request.headers
      .get("cookie")
      ?.match(/homelog_session=([^;]+)/)?.[1];
    if (raw)
      await env.DB.prepare(
        "UPDATE sessions SET revoked_at=? WHERE token_hash=?",
      )
        .bind(Date.now(), await digest(raw))
        .run();
    return new Response(JSON.stringify({ ok: true }), {
      headers: { ...headers, "set-cookie": setCookie("", 0) },
    });
  }
  if (url.pathname === "/api/auth/register" && request.method === "POST") {
    const b = await request.json();
    if (!b.email || !b.password || !b.name || b.password.length < 12)
      return json(
        { error: "name, email and a 12-character password are required" },
        400,
      );
    const exists = await env.DB.prepare("SELECT id FROM users WHERE email=?")
      .bind(b.email.toLowerCase())
      .first();
    if (exists) return json({ error: "account already exists" }, 409);
    const workspaceId = id("ws"),
      userId = id("usr"),
      salt = crypto.randomUUID(),
      passwordHash = await hashPassword(b.password, salt);
    await env.DB.batch([
      env.DB.prepare("INSERT INTO workspaces(id,name) VALUES (?,?)").bind(
        workspaceId,
        b.workspace || `${b.name}'s workspace`,
      ),
      env.DB.prepare(
        "INSERT INTO users(id,workspace_id,name,email,password_hash,password_salt,role) VALUES (?,?,?,?,?,?,?)",
      ).bind(
        userId,
        workspaceId,
        b.name,
        b.email.toLowerCase(),
        passwordHash,
        salt,
        "company_admin",
      ),
    ]);
    return loginUser(
      {
        id: userId,
        workspace_id: workspaceId,
        name: b.name,
        email: b.email.toLowerCase(),
        role: "company_admin",
      },
      request,
      env,
    );
  }
  if (url.pathname === "/api/auth/login" && request.method === "POST") {
    const b = await request.json();
    const user = await env.DB.prepare(
      "SELECT * FROM users WHERE email=? AND active=1",
    )
      .bind((b.email || "").toLowerCase())
      .first();
    if (
      !user ||
      (await hashPassword(b.password || "", user.password_salt)) !==
        user.password_hash
    )
      return json({ error: "invalid email or password" }, 401);
    if (user.mfa_enabled && !(await validTotp(user.mfa_secret, b.code)))
      return json(
        { error: "mfa code required or invalid", mfa_required: true },
        401,
      );
    return loginUser(user, request, env);
  }
  if (url.pathname === "/api/auth/accept-invite" && request.method === "POST") {
    const b = await request.json();
    const inv = await env.DB.prepare(
      "SELECT * FROM invitations WHERE token_hash=? AND accepted_at IS NULL AND expires_at>?",
    )
      .bind(await digest(b.token || ""), Date.now())
      .first();
    if (!inv) return json({ error: "invite is invalid or expired" }, 400);
    if (!b.name || !b.password || b.password.length < 12)
      return json(
        { error: "name and a 12-character password are required" },
        400,
      );
    const salt = crypto.randomUUID(),
      userId = id("usr"),
      email = inv.email.toLowerCase();
    await env.DB.batch([
      env.DB.prepare(
        "INSERT INTO users(id,workspace_id,name,email,password_hash,password_salt,role) VALUES (?,?,?,?,?,?,?)",
      ).bind(
        userId,
        inv.workspace_id,
        b.name,
        email,
        await hashPassword(b.password, salt),
        salt,
        inv.role,
      ),
      env.DB.prepare("UPDATE invitations SET accepted_at=? WHERE id=?").bind(
        Date.now(),
        inv.id,
      ),
    ]);
    return loginUser(
      {
        id: userId,
        workspace_id: inv.workspace_id,
        name: b.name,
        email,
        role: inv.role,
      },
      request,
      env,
    );
  }
  return null;
}
async function loginUser(user, request, env) {
  const token = crypto.randomUUID() + crypto.randomUUID(),
    expires = Date.now() + 1000 * 60 * 60 * 12;
  await env.DB.prepare(
    "INSERT INTO sessions(id,user_id,token_hash,expires_at) VALUES (?,?,?,?)",
  )
    .bind(id("ses"), user.id, await digest(token), expires)
    .run();
  await env.DB.prepare(
    "INSERT INTO auth_events(id,user_id,email,event) VALUES (?,?,?,?)",
  )
    .bind(id("auth"), user.id, user.email, "login")
    .run();
  return new Response(
    JSON.stringify({
      user: {
        id: user.id,
        workspace_id: user.workspace_id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    }),
    { headers: { ...headers, "set-cookie": setCookie(token, 60 * 60 * 12) } },
  );
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS")
      return new Response(null, { status: 204, headers });
    try {
      if (url.pathname === "/api/health")
        return json({
          ok: true,
          service: "homelog",
          database: Boolean(env.DB),
          files: Boolean(env.FILES),
        });
      if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
      const authResponse = await publicAuth(url, request, env);
      if (authResponse) return authResponse;
      const user = await auth(request, env);
      if (!user) return json({ error: "authentication required" }, 401);
      if (url.pathname === "/api/auth/mfa/setup" && request.method === "POST") {
        const secret = crypto
          .randomUUID()
          .replaceAll("-", "")
          .slice(0, 20)
          .toUpperCase();
        await env.DB.prepare(
          "UPDATE users SET mfa_secret=? WHERE id=? AND workspace_id=?",
        )
          .bind(secret, user.id, user.workspace_id)
          .run();
        return json({
          secret,
          otpauth: `otpauth://totp/HomeLog:${encodeURIComponent(user.email)}?secret=${secret}&issuer=HomeLog`,
        });
      }
      if (
        url.pathname === "/api/auth/mfa/enable" &&
        request.method === "POST"
      ) {
        const row = await env.DB.prepare(
          "SELECT mfa_secret FROM users WHERE id=? AND workspace_id=?",
        )
          .bind(user.id, user.workspace_id)
          .first();
        const b = await request.json();
        if (!row?.mfa_secret || !(await validTotp(row.mfa_secret, b.code)))
          return json({ error: "invalid mfa code" }, 400);
        await env.DB.prepare(
          "UPDATE users SET mfa_enabled=1 WHERE id=? AND workspace_id=?",
        )
          .bind(user.id, user.workspace_id)
          .run();
        return json({ ok: true });
      }
      if (url.pathname === "/api/invitations" && request.method === "POST") {
        if (user.role !== "company_admin")
          return json({ error: "forbidden" }, 403);
        const b = await request.json(),
          email = (b.email || "").toLowerCase();
        if (!email) return json({ error: "email is required" }, 400);
        const role = ["agent", "employee"].includes(b.role) ? b.role : "agent",
          token = crypto.randomUUID() + crypto.randomUUID(),
          expires = Date.now() + 604800000;
        await env.DB.prepare(
          "INSERT INTO invitations(id,workspace_id,email,role,token_hash,expires_at) VALUES (?,?,?,?,?,?)",
        )
          .bind(
            id("inv"),
            user.workspace_id,
            email,
            role,
            await digest(token),
            expires,
          )
          .run();
        return json(
          { invite: { email, role, expires_at: expires, accept_token: token } },
          201,
        );
      }
      if (url.pathname === "/api/invitations" && request.method === "GET") {
        if (user.role !== "company_admin")
          return json({ error: "forbidden" }, 403);
        return json({
          invitations: (
            await env.DB.prepare(
              "SELECT id,email,role,expires_at,accepted_at,created_at FROM invitations WHERE workspace_id=? ORDER BY created_at DESC",
            )
              .bind(user.workspace_id)
              .all()
          ).results,
        });
      }
      if (url.pathname === "/api/team" && request.method === "GET")
        return json({
          members: (
            await env.DB.prepare(
              "SELECT id,name,email,role,active,mfa_enabled,created_at FROM users WHERE workspace_id=? ORDER BY name",
            )
              .bind(user.workspace_id)
              .all()
          ).results,
        });
      if (url.pathname === "/api/properties" && request.method === "GET")
        return json({
          properties: (
            await env.DB.prepare(
              "SELECT * FROM properties WHERE workspace_id=? ORDER BY address",
            )
              .bind(user.workspace_id)
              .all()
          ).results,
        });
      if (url.pathname === "/api/inspections" && request.method === "GET")
        return json({
          inspections: (
            await env.DB.prepare(
              "SELECT inspections.*,properties.address FROM inspections JOIN properties ON properties.id=inspections.property_id AND properties.workspace_id=? ORDER BY scheduled_for",
            )
              .bind(user.workspace_id)
              .all()
          ).results,
        });
      if (url.pathname === "/api/properties" && request.method === "POST") {
        if (!["company_admin", "agent"].includes(user.role))
          return json({ error: "forbidden" }, 403);
        const b = await request.json();
        if (!b.address) return json({ error: "address is required" }, 400);
        const r = {
          id: id("prop"),
          workspace_id: user.workspace_id,
          address: b.address,
          details: b.details || "",
          status: "New",
          open_items: 0,
        };
        await env.DB.prepare(
          "INSERT INTO properties(id,workspace_id,address,details,status,open_items) VALUES (?,?,?,?,?,?)",
        )
          .bind(r.id, r.workspace_id, r.address, r.details, r.status, 0)
          .run();
        return json({ property: r }, 201);
      }
      if (url.pathname === "/api/issues" && request.method === "POST") {
        const b = await request.json();
        if (!b.property_id)
          return json({ error: "property_id is required" }, 400);
        const owns = await env.DB.prepare(
          "SELECT id FROM properties WHERE id=? AND workspace_id=?",
        )
          .bind(b.property_id, user.workspace_id)
          .first();
        if (!owns) return json({ error: "property not found" }, 404);
        const r = {
          id: id("issue"),
          property_id: b.property_id,
          title: b.title || "Untitled issue",
          description: b.description || "",
          reported_by: b.reported_by || user.name,
        };
        await env.DB.prepare(
          "INSERT INTO issues(id,workspace_id,property_id,title,description,reported_by) VALUES (?,?,?,?,?,?)",
        )
          .bind(
            r.id,
            user.workspace_id,
            r.property_id,
            r.title,
            r.description,
            r.reported_by,
          )
          .run();
        return json({ issue: r }, 201);
      }
      if (url.pathname === "/api/messages" && request.method === "POST") {
        const b = await request.json();
        if (!b.property_id)
          return json({ error: "property_id is required" }, 400);
        const owns = await env.DB.prepare(
          "SELECT id FROM properties WHERE id=? AND workspace_id=?",
        )
          .bind(b.property_id, user.workspace_id)
          .first();
        if (!owns) return json({ error: "property not found" }, 404);
        const r = {
          id: id("msg"),
          property_id: b.property_id,
          sender_role: user.role,
          sender_name: user.name,
          body: b.body || "",
        };
        await env.DB.prepare(
          "INSERT INTO messages(id,workspace_id,property_id,sender_role,sender_name,body) VALUES (?,?,?,?,?,?)",
        )
          .bind(
            r.id,
            user.workspace_id,
            r.property_id,
            r.sender_role,
            r.sender_name,
            r.body,
          )
          .run();
        return json({ message: r }, 201);
      }
      if (url.pathname === "/api/files" && request.method === "PUT") {
        if (!env.FILES) return json({ error: "file storage unavailable" }, 503);
        const key = `${user.workspace_id}/${url.searchParams.get("key") || `uploads/${crypto.randomUUID()}`}`;
        await env.FILES.put(key, request.body, {
          httpMetadata: {
            contentType:
              request.headers.get("content-type") || "application/octet-stream",
          },
        });
        return json({ key }, 201);
      }
      return json({ error: "not found" }, 404);
    } catch (e) {
      return json(
        { error: e instanceof Error ? e.message : "request failed" },
        500,
      );
    }
  },
};
