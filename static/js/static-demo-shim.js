(() => {
  const SITE_DEMO = {"demo_label": "Preset identity concepts", "demo_preset_only": true, "demo_types": [{"id": "roles", "label": "Access Roles"}, {"id": "security", "label": "Zero-Trust Policies"}, {"id": "history", "label": "Audit Events"}], "demo_items": [{"name": "Workspace Admin · Privileged Policy Preset", "provider": "RBAC Blueprint · Concept", "detail": "Full tenant governance across billing, SSO federation, API keys, and immutable audit logs.", "price": "Preset · Full Scope", "meta": "ROLE RL-101 · Concept Only", "badge": "Not a Login", "types": ["roles"]}, {"name": "Finance Auditor · Read-Scoped Policy Preset", "provider": "RBAC Blueprint · Concept", "detail": "Least-privilege billing ledger and compliance log inspection with zero write or key rights.", "price": "Preset · Scoped Read", "meta": "ROLE RL-102 · Concept Only", "badge": "Not a Login", "types": ["roles"]}, {"name": "External Partner · Segmented Access Preset", "provider": "RBAC Blueprint · Concept", "detail": "Isolated workspace access denying billing, directory exports, and production API credentials.", "price": "Preset · Restricted", "meta": "ROLE RL-103 · Concept Only", "badge": "Not a Login", "types": ["roles"]}, {"name": "WebAuthn Passkey · Origin-Bound Attestation", "provider": "Zero-Trust Architecture · Concept", "detail": "Phishing-resistant FIDO2 public-key verification bound cryptographically to relying-party origin.", "price": "Preset · FIDO2", "meta": "POLICY SC-201 · Concept Only", "badge": "Not a Login", "types": ["security"]}, {"name": "SAML 2.0 & OIDC · Enterprise IdP Federation", "provider": "Zero-Trust Architecture · Concept", "detail": "Signed XML/JWT assertions with just-in-time SCIM role provisioning and clock-skew validation.", "price": "Preset · SAML 2.0", "meta": "POLICY SC-202 · Concept Only", "badge": "Not a Login", "types": ["security"]}, {"name": "Hardware Security Key · CTAP2 Enforcement", "provider": "Zero-Trust Architecture · Concept", "detail": "Physical USB-C/NFC presence verification required for high-impact treasury and admin actions.", "price": "Preset · CTAP2", "meta": "POLICY SC-203 · Concept Only", "badge": "Not a Login", "types": ["security"]}, {"name": "Quarterly Access Recertification · Summary", "provider": "Audit Blueprint · Concept", "detail": "Simulated governance log documenting periodic manager sign-off on privileged tenant roles.", "price": "Preset · Verified", "meta": "AUDIT AH-301 · Concept Only", "badge": "Not a Login", "types": ["history"]}, {"name": "SCIM Directory Deprovisioning · Trace", "provider": "Audit Blueprint · Concept", "detail": "Simulated automated revocation of scoped session tokens within 2 seconds of IdP offboarding.", "price": "Preset · Automated", "meta": "AUDIT AH-302 · Concept Only", "badge": "Not a Login", "types": ["history"]}, {"name": "Device Posture & Geo-Policy · Snapshot", "provider": "Audit Blueprint · Concept", "detail": "Simulated continuous authorization trace verifying managed endpoint compliance prior to token issue.", "price": "Preset · Compliant", "meta": "AUDIT AH-303 · Concept Only", "badge": "Not a Login", "types": ["history"]}]};
  const origFetch = window.fetch ? window.fetch.bind(window) : null;
  if (!origFetch) return;

  function buildDemoPayload(urlString) {
    const parsed = new URL(urlString, window.location.origin);
    const validTypes = new Set(SITE_DEMO.demo_types.map((t) => t.id));
    const kind = (parsed.searchParams.get("type") || SITE_DEMO.demo_types[0].id).toLowerCase();
    if (!validTypes.has(kind)) {
      return { status: 400, body: { error: "Choose one of the available demo categories." } };
    }
    const rawQuery = SITE_DEMO.demo_preset_only
      ? ""
      : (parsed.searchParams.get("query") || "").trim().slice(0, 120);
    let items = SITE_DEMO.demo_items.filter((item) => item.types.includes(kind));
    if (rawQuery && !SITE_DEMO.demo_preset_only) {
      const needle = rawQuery.toLowerCase();
      items = [...items].sort((a, b) => {
        const aHit = Object.values(a).join(" ").toLowerCase().includes(needle) ? 0 : 1;
        const bHit = Object.values(b).join(" ").toLowerCase().includes(needle) ? 0 : 1;
        return aHit - bHit;
      });
      items = items.map((item) => ({ ...item, name: `${rawQuery} · ${item.name}` }));
    }
    return {
      status: 200,
      body: {
        demo: true,
        type: kind,
        query: rawQuery,
        label: SITE_DEMO.demo_label,
        results: items.slice(0, 3),
      },
    };
  }

  window.fetch = function staticDemoFetch(input, init) {
    const urlStr = typeof input === "string" ? input : (input && input.url) || "";
    if (/(^|\/)(api\/demo|api\/search)(\?|$)/.test(urlStr)) {
      const res = buildDemoPayload(urlStr);
      return Promise.resolve(
        new Response(JSON.stringify(res.body), {
          status: res.status,
          headers: { "Content-Type": "application/json" },
        })
      );
    }
    return origFetch(input, init);
  };
})();
