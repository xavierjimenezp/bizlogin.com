(() => {
  const toastEl = document.getElementById('toast');
  let toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('visible'), 3000);
  }

  // Mobile menu
  const menuToggle = document.querySelector('.bl-menu-toggle');
  const nav = document.getElementById('bl-nav');
  if (menuToggle && nav) {
    menuToggle.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(open));
    });
  }

  // Part A: Preset-Only Passkey & SSO Flow Simulator
  const authStudio = document.getElementById('auth-flow-studio');
  if (authStudio) {
    const METHODS = {
      passkey: {
        badge: 'FIDO2 / WEBAUTHN',
        stages: [
          'Generate 256-bit origin-bound challenge nonce for rpId "bizlogin.com" (concept preview).',
          'Verify biometric resident-key ECDSA P-256 signature and userVerification=required.',
          'Issue 15-minute scoped session JWT with phishing-resistant AMR claim ["hwk", "user"].',
        ],
        policy: (stage) => ({
          mode: 'CONCEPT_PREVIEW_ONLY',
          credentials_collected: false,
          protocol: 'WebAuthn / FIDO2 Level 3',
          relying_party: 'bizlogin.com (simulated)',
          verification_stage: stage === 0 ? 'READY' : stage < 3 ? `IN_PROGRESS_STEP_${stage}` : 'ATTESTED',
          amr: ['hwk', 'biometric_uv'],
          session_ttl_seconds: 900,
          token_binding: 'origin_strict',
          risk_score: 0.02,
        }),
      },
      saml: {
        badge: 'SAML 2.0 / OIDC',
        stages: [
          'Dispatch signed AuthnRequest with tenant IdP entityID and strict ACS callback pin.',
          'Validate RSA-SHA256 XML assertion signature, audience restriction, and clock skew.',
          'Map SCIM enterprise group claims into least-privilege workspace session token.',
        ],
        policy: (stage) => ({
          mode: 'CONCEPT_PREVIEW_ONLY',
          credentials_collected: false,
          protocol: 'SAML 2.0 Enterprise Federation',
          idp_preset: 'enterprise-idp.example (simulated)',
          verification_stage: stage === 0 ? 'READY' : stage < 3 ? `IN_PROGRESS_STEP_${stage}` : 'ASSERTION_VERIFIED',
          scim_sync: 'just_in_time',
          session_ttl_seconds: 1800,
          assertion_signature: 'RSA-SHA256',
          risk_score: 0.04,
        }),
      },
      hardware: {
        badge: 'CTAP2 SECURITY KEY',
        stages: [
          'Send hardware-bound challenge nonce over CTAP2 USB-C / NFC transport channel.',
          'Confirm physical key touch (UP=1), attestation certificate chain, and counter monotonicity.',
          'Issue elevated step-up token authorized for high-impact administrative mutations.',
        ],
        policy: (stage) => ({
          mode: 'CONCEPT_PREVIEW_ONLY',
          credentials_collected: false,
          protocol: 'CTAP2 Hardware Token',
          authenticator_attachment: 'cross-platform',
          verification_stage: stage === 0 ? 'READY' : stage < 3 ? `IN_PROGRESS_STEP_${stage}` : 'HARDWARE_ATTESTED',
          user_presence_verified: stage >= 2,
          step_up_clearance: stage === 3 ? 'GRANTED_SIMULATED' : 'PENDING',
          session_ttl_seconds: 600,
          risk_score: 0.01,
        }),
      },
    };

    let currentMethod = 'passkey';
    let sequenceTimers = [];

    const methodTabs = Array.from(authStudio.querySelectorAll('.bl-method-tab'));
    const runBtn = document.getElementById('run-sequence-btn');
    const seqStatus = document.getElementById('seq-status-text');
    const policyBadge = document.getElementById('policy-method-badge');
    const policyOutput = document.getElementById('policy-json-output');
    const stageEls = [1, 2, 3].map((n) => authStudio.querySelector(`[data-stage="${n}"]`));
    const pillEls = [1, 2, 3].map((n) => authStudio.querySelector(`[data-stage-pill="${n}"]`));
    const descEls = [1, 2, 3].map((n) => document.getElementById(`stage-${n}-desc`));

    function clearSequenceTimers() {
      sequenceTimers.forEach((id) => clearTimeout(id));
      sequenceTimers = [];
    }

    function renderMethodState(stageCompleted) {
      const cfg = METHODS[currentMethod];
      policyBadge.textContent = cfg.badge;
      policyOutput.textContent = JSON.stringify(cfg.policy(stageCompleted), null, 2);

      cfg.stages.forEach((text, i) => {
        if (descEls[i]) descEls[i].textContent = text;
        const stepNum = i + 1;
        const el = stageEls[i];
        const pill = pillEls[i];
        if (!el || !pill) return;

        el.classList.remove('is-active', 'is-complete');
        if (stageCompleted >= stepNum) {
          el.classList.add('is-complete');
          pill.textContent = 'VERIFIED';
        } else if (stageCompleted > 0 && stageCompleted + 1 === stepNum) {
          el.classList.add('is-active');
          pill.textContent = 'VERIFYING...';
        } else {
          pill.textContent = 'STANDBY';
        }
      });
    }

    methodTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        clearSequenceTimers();
        currentMethod = tab.dataset.method;
        methodTabs.forEach((other) => {
          const active = other === tab;
          other.classList.toggle('active', active);
          other.setAttribute('aria-selected', String(active));
          other.setAttribute('aria-pressed', String(active));
        });
        seqStatus.textContent = `Preset selected: ${METHODS[currentMethod].badge} · Ready to simulate`;
        renderMethodState(0);
      });
    });

    runBtn.addEventListener('click', () => {
      clearSequenceTimers();
      renderMethodState(0);
      seqStatus.textContent = 'Stage 1/3 · Issuing origin-bound challenge...';
      stageEls[0].classList.add('is-active');
      pillEls[0].textContent = 'CHALLENGING...';

      sequenceTimers.push(
        setTimeout(() => {
          renderMethodState(1);
          seqStatus.textContent = 'Stage 2/3 · Verifying cryptographic attestation...';
        }, 450)
      );

      sequenceTimers.push(
        setTimeout(() => {
          renderMethodState(2);
          seqStatus.textContent = 'Stage 3/3 · Minting scoped zero-trust session token...';
        }, 1050)
      );

      sequenceTimers.push(
        setTimeout(() => {
          renderMethodState(3);
          seqStatus.textContent = `Complete · Simulated ${METHODS[currentMethod].badge} verification succeeded (no real session created)`;
          showToast(`Preset ${METHODS[currentMethod].badge} sequence verified`);
        }, 1650)
      );
    });

    renderMethodState(0);
  }

  // Part B: Interactive Role-Based Access Control (RBAC) Matrix
  const rbacMatrixEl = document.getElementById('rbac-matrix');
  if (rbacMatrixEl) {
    const PERSONAS = {
      admin: {
        label: 'WORKSPACE ADMIN',
        summary: 'Full tenant governance across billing, identity federation, API credentials, and compliance exports with mandatory passkey step-up.',
        caps: [
          {
            domain: 'Billing & Invoices',
            access: 'allow',
            badge: 'Allowed',
            detail: 'Manage subscription plans, payment methods, and tax entity records.',
            scope: 'scope: billing:write · step-up required',
          },
          {
            domain: 'Team Directory',
            access: 'allow',
            badge: 'Allowed',
            detail: 'Provision members, configure SAML/SCIM mappings, and revoke active tokens.',
            scope: 'scope: directory:admin',
          },
          {
            domain: 'API Keys & Webhooks',
            access: 'allow',
            badge: 'Allowed',
            detail: 'Mint scoped machine tokens, rotate signing secrets, and set IP allowlists.',
            scope: 'scope: keys:rotate · CTAP2',
          },
          {
            domain: 'Audit Logs',
            access: 'allow',
            badge: 'Allowed',
            detail: 'Stream immutable JSON audit trails to enterprise SIEM destinations.',
            scope: 'scope: audit:stream',
          },
        ],
      },
      auditor: {
        label: 'FINANCE AUDITOR',
        summary: 'Read-scoped compliance persona granted transparent inspection of billing and immutable audit trails without mutation privileges.',
        caps: [
          {
            domain: 'Billing & Invoices',
            access: 'read',
            badge: 'Read-Only',
            detail: 'Inspect invoices, seat usage statements, and historical settlement receipts.',
            scope: 'scope: billing:read',
          },
          {
            domain: 'Team Directory',
            access: 'read',
            badge: 'Read-Only',
            detail: 'View active role assignments for quarterly access recertification.',
            scope: 'scope: directory:list',
          },
          {
            domain: 'API Keys & Webhooks',
            access: 'deny',
            badge: 'Denied',
            detail: 'Blocked from viewing, creating, or rotating production machine secrets.',
            scope: 'policy: explicit_deny',
          },
          {
            domain: 'Audit Logs',
            access: 'allow',
            badge: 'Allowed',
            detail: 'Export signed SOC 2 and ISO 27001 access verification bundles.',
            scope: 'scope: audit:export',
          },
        ],
      },
      partner: {
        label: 'EXTERNAL PARTNER',
        summary: 'Tightly segmented collaborator boundary isolating partner workflows from internal directory, financial billing, and security infrastructure.',
        caps: [
          {
            domain: 'Billing & Invoices',
            access: 'deny',
            badge: 'Denied',
            detail: 'Zero visibility into organization billing, pricing contracts, or invoices.',
            scope: 'policy: explicit_deny',
          },
          {
            domain: 'Team Directory',
            access: 'deny',
            badge: 'Denied',
            detail: 'Restricted to assigned project channel; full org chart is hidden.',
            scope: 'policy: tenant_isolated',
          },
          {
            domain: 'API Keys & Webhooks',
            access: 'read',
            badge: 'Sandbox Only',
            detail: 'Inspect non-production webhook test payloads for assigned integration.',
            scope: 'scope: sandbox:read',
          },
          {
            domain: 'Audit Logs',
            access: 'deny',
            badge: 'Denied',
            detail: 'Internal security and authentication audit logs remain strictly confidential.',
            scope: 'policy: explicit_deny',
          },
        ],
      },
    };

    const personaBtns = Array.from(document.querySelectorAll('.bl-persona-btn'));
    const activePersonaBadge = document.getElementById('rbac-active-persona');
    const summaryEl = document.getElementById('rbac-summary');

    function renderPersona(key) {
      const persona = PERSONAS[key];
      if (!persona) return;
      if (activePersonaBadge) activePersonaBadge.textContent = `ACTIVE PRESET: ${persona.label}`;
      if (summaryEl) summaryEl.textContent = persona.summary;

      rbacMatrixEl.innerHTML = '';
      persona.caps.forEach((cap) => {
        const card = document.createElement('article');
        card.className = `bl-rbac-card is-${cap.access}`;

        const top = document.createElement('div');
        top.className = 'bl-rbac-top';
        const h4 = document.createElement('h4');
        h4.textContent = cap.domain;
        const badge = document.createElement('span');
        badge.className = `bl-access-badge bl-access-badge--${cap.access}`;
        badge.textContent = cap.badge;
        top.append(h4, badge);

        const p = document.createElement('p');
        p.textContent = cap.detail;

        const scope = document.createElement('span');
        scope.className = 'bl-rbac-scope';
        scope.textContent = cap.scope;

        card.append(top, p, scope);
        rbacMatrixEl.appendChild(card);
      });
    }

    personaBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        personaBtns.forEach((other) => {
          const active = other === btn;
          other.classList.toggle('active', active);
          other.setAttribute('aria-pressed', String(active));
        });
        renderPersona(btn.dataset.persona);
      });
    });

    renderPersona('admin');
  }

  // Part C: Progressive preset scenario tabs (uses /api/demo with zero user text)
  const presetGroup = document.querySelector('.bl-preset-tabs');
  const resultsEl = document.getElementById('search-results');

  if (presetGroup && resultsEl) {
    const apiUrl = presetGroup.dataset.apiUrl;
    const presetLinks = Array.from(presetGroup.querySelectorAll('.bl-preset-tab'));

    function renderPresetResults(payload) {
      resultsEl.hidden = false;
      resultsEl.innerHTML = '';

      const head = document.createElement('div');
      head.className = 'bl-results-head';
      const left = document.createElement('div');
      const eyebrow = document.createElement('span');
      eyebrow.className = 'bl-results-eyebrow';
      eyebrow.textContent = 'SIMULATED SEARCH';
      const h4 = document.createElement('h4');
      h4.textContent = `${payload.label} · ${payload.type}`;
      left.append(eyebrow, h4);

      const count = document.createElement('span');
      count.className = 'bl-results-count';
      count.textContent = `${payload.results.length} presets`;
      head.append(left, count);

      const grid = document.createElement('div');
      grid.className = 'bl-results-grid';

      payload.results.forEach((item) => {
        const card = document.createElement('article');
        card.className = 'bl-result-card';

        const top = document.createElement('div');
        top.className = 'bl-result-top';
        const badge = document.createElement('span');
        badge.className = 'bl-result-badge';
        badge.textContent = item.badge;
        const price = document.createElement('strong');
        price.textContent = item.price;
        top.append(badge, price);

        const h5 = document.createElement('h5');
        h5.textContent = item.name;
        const prov = document.createElement('p');
        prov.className = 'bl-result-provider';
        prov.textContent = item.provider;
        const det = document.createElement('p');
        det.className = 'bl-result-detail';
        det.textContent = item.detail;

        const foot = document.createElement('div');
        foot.className = 'bl-result-foot';
        const meta = document.createElement('span');
        meta.textContent = item.meta;
        const tag = document.createElement('span');
        tag.textContent = 'Preset preview';
        foot.append(meta, tag);

        card.append(top, h5, prov, det, foot);
        grid.appendChild(card);
      });

      resultsEl.append(head, grid);
    }

    presetLinks.forEach((link) => {
      link.addEventListener('click', async (event) => {
        event.preventDefault();
        const kind = link.dataset.presetType;
        presetLinks.forEach((other) => {
          const active = other === link;
          other.classList.toggle('active', active);
          other.setAttribute('aria-pressed', String(active));
        });
        try {
          const res = await fetch(`${apiUrl}?type=${encodeURIComponent(kind)}`);
          if (!res.ok) return;
          renderPresetResults(await res.json());
        } catch (_err) {
          window.location.href = link.href;
        }
      });
    });
  }
})();
