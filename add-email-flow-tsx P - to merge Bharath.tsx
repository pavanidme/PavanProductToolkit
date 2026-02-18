import { useState } from "react";

const phases = [
  {
    name: "Phase 1 — Email Entry & Configuration",
    color: "#1E40AF",
    refScreen: "Screens: Wallet Email List → Add Email Form → Type Detection → Primary Selection → Confirm & Proceed",
    steps: [
      {
        id: 1,
        action: "Member taps '+ Add an email' and enters a new email address",
        refScreen: "Screen: Add Email to Wallet",
        refDesc: "Member is on My Wallet → Email Addresses. They tap '+ Add an email,' which expands an inline form. The member types their new email address and the system validates format in real time.",
        rules: [
          "Wallet must be in ACTIVE status — only active wallets can have new emails added",
          "All emails are added, modified, or removed only through the wallet boundary",
          "Person must be the primary owner of the wallet — shared users cannot add emails",
          "Email must be in valid format (user@domain.tld) — client-side regex validates before server submission",
          "Email comparison is case-insensitive — system normalizes to lowercase before any check",
          "Email must be globally unique across all wallets in the network",
          "If the email exists on another wallet, addition is blocked unless explicitly part of a wallet-sharing relationship",
          "If a duplicate is detected, the system must initiate a merge or relationship-establishment workflow",
          "Email domain must resolve to a known Organization entity (e.g., gmail.com → Google LLC)",
          "The resolved Organization must have org_type = EMAIL_PROVIDER",
          "If domain resolves to an Organization with a different org_type, addition is blocked",
          "If domain is unrecognized, a placeholder Organization is created pending classification",
          "Email must reference its providing Organization via org_id — persisted at creation time",
          "Input field auto-focuses on expand and trims leading/trailing whitespace on blur"
        ],
        apis: [
          { name: "GET /persons/{person_id}/wallets/{wallet_id}", type: "new", desc: "Validate wallet is ACTIVE, belongs to authenticated member, and member is primary owner" },
          { name: "GET /persons/{person_id}/wallets/{wallet_id}/emails", type: "new", desc: "Fetch current email list to check for self-duplicates on this wallet" },
          { name: "GET /emails/{email}/existence", type: "new", desc: "Network-wide uniqueness check — returns whether email exists on any wallet" },
          { name: "GET /organizations/by-domain/{domain}", type: "new", desc: "Resolve email domain to Organization entity and validate org_type = EMAIL_PROVIDER" }
        ],
        tables: [
          { name: "graph.wallets", op: "READ", fields: "wallet_id, person_id, status, primary_owner_person_id", reason: "Validate wallet is Active and member is primary owner" },
          { name: "graph.emails", op: "READ", fields: "email_address, wallet_id, status", reason: "Check for duplicate email on member's wallet and network-wide" },
          { name: "graph.persons", op: "READ", fields: "person_id, session_token, session_expires_at", reason: "Validate authenticated session" },
          { name: "graph.organizations", op: "READ", fields: "org_id, org_name, org_type, domain", reason: "Resolve domain to Organization and validate EMAIL_PROVIDER type" }
        ],
        ddd: {
          aggregateRoots: ["Wallet — entry point; owns email addition and enforces uniqueness", "Person — authenticated actor; must be primary wallet owner", "Organization — resolved from email domain; must have org_type = EMAIL_PROVIDER"],
          entities: ["Email — being validated against existing emails network-wide"],
          valueObjects: ["EmailAddress — validated format, case-insensitive normalization", "WalletStatus — must equal ACTIVE", "OrgType — must be EMAIL_PROVIDER"]
        },
        erd: {
          before: [
            { entity: "Person", color: "#3B82F6", fields: [{ k: "person_id", v: "P-001" }, { k: "session", v: "ACTIVE" }] },
            { entity: "Wallet", color: "#1E40AF", fields: [{ k: "wallet_id", v: "W-001" }, { k: "status", v: "ACTIVE" }, { k: "primary_owner", v: "P-001" }] },
            { entity: "Email (existing primary)", color: "#6B7280", fields: [{ k: "email_id", v: "EM-100" }, { k: "address", v: "old@work.com" }, { k: "is_primary", v: "true" }, { k: "is_wallet_identifier", v: "true" }, { k: "status", v: "VERIFIED" }, { k: "org_id", v: "ORG-ACME" }] },
            { entity: "Organization (Gmail)", color: "#6B7280", fields: [{ k: "org_id", v: "ORG-GMAIL" }, { k: "org_type", v: "EMAIL_PROVIDER" }] },
            { entity: "Organization (Acme)", color: "#6B7280", fields: [{ k: "org_id", v: "ORG-ACME" }, { k: "org_type", v: "EMPLOYER" }] }
          ],
          after: [
            { entity: "Person", color: "#3B82F6", fields: [{ k: "person_id", v: "P-001" }, { k: "session", v: "ACTIVE" }] },
            { entity: "Wallet", color: "#1E40AF", fields: [{ k: "wallet_id", v: "W-001" }, { k: "status", v: "ACTIVE" }, { k: "primary_owner", v: "P-001" }] },
            { entity: "Email (existing primary)", color: "#6B7280", fields: [{ k: "email_id", v: "EM-100" }, { k: "address", v: "old@work.com" }, { k: "is_primary", v: "true" }, { k: "is_wallet_identifier", v: "true" }, { k: "status", v: "VERIFIED" }, { k: "org_id", v: "ORG-ACME" }] },
            { entity: "Organization (Gmail)", color: "#6B7280", fields: [{ k: "org_id", v: "ORG-GMAIL" }, { k: "org_type", v: "EMAIL_PROVIDER" }] },
            { entity: "Organization (Acme)", color: "#6B7280", fields: [{ k: "org_id", v: "ORG-ACME" }, { k: "org_type", v: "EMPLOYER" }] },
            { entity: "✅ Validation Pass", color: "#059669", isNew: true, fields: [{ k: "format", v: "PASS", changed: true }, { k: "duplicate", v: "PASS", changed: true }, { k: "org_resolved", v: "ORG-GMAIL", changed: true }] }
          ],
          links: { before: ["Person --OWNS--> Wallet", "Wallet --HAS_EMAIL--> Email (existing)", "Email --PROVIDED_BY--> Org (Acme)"], after: ["Person --OWNS--> Wallet", "Wallet --HAS_EMAIL--> Email (existing)", "Email --PROVIDED_BY--> Org (Acme)", "Validation --RESOLVED_ORG--> Org (Gmail)"] }
        }
      },
      {
        id: 2,
        action: "System auto-detects email type (Personal or Work) based on domain and Organization",
        refScreen: "Screen: Email Type Detection",
        refDesc: "System checks domain against Organization registry. Radio buttons for 'Personal' and 'Work / School'. Appropriate option auto-selected.",
        rules: [
          "Email must have a classification — one of PERSONAL or WORK",
          "System resolves domain to Organization entity and inspects org_type",
          "If org_type = EMAIL_PROVIDER → auto-select PERSONAL",
          "If org_type = EMPLOYER or EDUCATIONAL → auto-select WORK",
          "If org_type = GOVERNMENT → auto-select WORK and flag for review",
          "If domain unrecognized, no radio button pre-selected — member must choose",
          "Organization must have a unique name globally",
          "Auto-detection is convenience only — label reads 'Detected as [type]'",
          "Domain classification list maintained by platform team",
          "Classification check performed client-side against cached domain list"
        ],
        apis: [
          { name: "GET /organizations/by-domain/{domain}", type: "new", desc: "Resolve domain to Organization — use org_type to determine PERSONAL vs WORK" },
          { name: "GET /email-domain-classifications", type: "new", desc: "Fetch cached domain classification list as fallback" }
        ],
        tables: [
          { name: "graph.organizations", op: "READ", fields: "org_id, org_name, org_type, domain", reason: "Resolve domain to Organization and derive classification" },
          { name: "graph.email_domain_classifications", op: "READ", fields: "domain, classification, updated_at", reason: "Fallback classification" }
        ],
        ddd: {
          aggregateRoots: ["Wallet — classification set within wallet boundary", "Person — authenticated member", "Organization — org_type drives classification"],
          entities: ["Email — classification being determined"],
          valueObjects: ["EmailDomain — for Organization lookup", "EmailClassification — PERSONAL, WORK", "OrgType — EMAIL_PROVIDER→PERSONAL; EMPLOYER→WORK"]
        },
        erd: {
          before: [
            { entity: "Organization (Gmail)", color: "#6B7280", fields: [{ k: "org_id", v: "ORG-GMAIL" }, { k: "org_type", v: "EMAIL_PROVIDER" }] },
            { entity: "Email (in-flight)", color: "#F59E0B", fields: [{ k: "address", v: "new@gmail.com" }, { k: "classification", v: "—" }, { k: "org_id", v: "—" }] }
          ],
          after: [
            { entity: "Organization (Gmail)", color: "#6B7280", fields: [{ k: "org_id", v: "ORG-GMAIL" }, { k: "org_type", v: "EMAIL_PROVIDER" }] },
            { entity: "Email (in-flight)", color: "#F59E0B", fields: [{ k: "address", v: "new@gmail.com" }, { k: "classification", v: "PERSONAL", changed: true }, { k: "org_id", v: "ORG-GMAIL", changed: true }] }
          ],
          links: { before: ["Email --DOMAIN_LOOKUP--> Org (Gmail)"], after: ["Email --PROVIDED_BY--> Org (Gmail)"] }
        }
      },
      {
        id: 3,
        action: "Member reviews type, optionally sets as primary, and taps 'Add & Verify'",
        refScreen: "Screen: Confirm Email Configuration",
        refDesc: "Member sees auto-selected type, can override. Checkbox: 'Make this my primary email.' Taps 'Add & Verify.'",
        rules: [
          "Member can override classification — unrestricted before submission",
          "Only one email per wallet can be designated PRIMARY — wallet-level invariant",
          "A wallet must have at most one primary email at any given time — swap deferred until verification",
          "Primary swap will NOT execute until successful OTP verification — deferred intent",
          "Email created with verification_status = UNVERIFIED",
          "Email must reference its providing Organization via org_id",
          "date_added timestamp recorded — starts 30-day verification window",
          "All emails added only through the wallet boundary",
          "System immediately initiates OTP possession check — no intermediate screen",
          "Any verified email on the wallet can serve as a wallet identifier — is_wallet_identifier is set to true upon verification, independent of primary status",
          "If network call fails, retry option shown — member does not re-enter email"
        ],
        apis: [
          { name: "POST /persons/{person_id}/wallets/{wallet_id}/emails", type: "new", desc: "Create email with status=UNVERIFIED, classification, org_id, set_as_primary intent" }
        ],
        tables: [
          { name: "graph.emails", op: "INSERT", fields: "email_id, wallet_id, person_id, email_address, classification, org_id, status='UNVERIFIED', is_wallet_identifier=false, set_as_primary_intent, date_added", reason: "Link new email in unverified state" },
          { name: "graph.wallet_to_emails", op: "INSERT", fields: "wallet_id, email_id, relationship_type='OWNS', created_at", reason: "Wallet-to-email edge" },
          { name: "graph.email_to_org", op: "INSERT", fields: "email_id, org_id, relationship_type='PROVIDED_BY', created_at", reason: "Email-to-org edge" }
        ],
        ddd: {
          aggregateRoots: ["Wallet — owns email creation; enforces one primary", "Person — identity owner", "Organization — referenced via org_id"],
          entities: ["Email — created UNVERIFIED with org_id"],
          valueObjects: ["EmailClassification — PERSONAL or WORK", "PrimaryIntent — deferred", "EmailStatus — UNVERIFIED", "WalletIdentifier — set true on verification, independent of primary"]
        },
        erd: {
          before: [
            { entity: "Wallet", color: "#1E40AF", fields: [{ k: "wallet_id", v: "W-001" }, { k: "emails", v: "[EM-100]" }] },
            { entity: "Email (existing)", color: "#6B7280", fields: [{ k: "email_id", v: "EM-100" }, { k: "is_primary", v: "true" }, { k: "is_wallet_identifier", v: "true" }] },
            { entity: "Organization (Gmail)", color: "#6B7280", fields: [{ k: "org_id", v: "ORG-GMAIL" }] }
          ],
          after: [
            { entity: "Wallet", color: "#1E40AF", fields: [{ k: "wallet_id", v: "W-001" }, { k: "emails", v: "[EM-100, EM-201]", changed: true }] },
            { entity: "Email (existing)", color: "#6B7280", fields: [{ k: "email_id", v: "EM-100" }, { k: "is_primary", v: "true" }, { k: "is_wallet_identifier", v: "true" }] },
            { entity: "Email (new)", color: "#059669", isNew: true, fields: [{ k: "email_id", v: "EM-201", changed: true }, { k: "address", v: "new@gmail.com", changed: true }, { k: "classification", v: "PERSONAL", changed: true }, { k: "is_primary", v: "false", changed: true }, { k: "is_wallet_identifier", v: "false", changed: true }, { k: "status", v: "UNVERIFIED", changed: true }] },
            { entity: "Organization (Gmail)", color: "#6B7280", fields: [{ k: "org_id", v: "ORG-GMAIL" }] }
          ],
          links: { before: ["Wallet --HAS_EMAIL--> Email (existing)"], after: ["Wallet --HAS_EMAIL--> Email (existing)", "Wallet --HAS_EMAIL--> Email (new)", "Email (new) --PROVIDED_BY--> Org (Gmail)"] }
        }
      }
    ]
  },
  {
    name: "Phase 2 — Possession Verification (OTP)",
    color: "#7C3AED",
    refScreen: "Screens: OTP Sent → Enter OTP → Validation Result",
    steps: [
      {
        id: 4,
        action: "System generates and sends a 6-digit OTP to the newly added email",
        refScreen: "Screen: OTP Sent — Check Your Inbox",
        refDesc: "'We sent a 6-digit code to j***n@gmail.com.' 10-minute countdown displayed.",
        rules: [
          "OTP is 6-digit, cryptographically secure",
          "OTP hashed (SHA-256 + salt) before storage — raw code never persisted",
          "OTP has 10-minute TTL — after expiry, invalidated",
          "Email status transitions UNVERIFIED → PENDING on OTP send",
          "OTP email sent to full address; UI shows masked version",
          "Email delivery logged (SENT, DELIVERED, BOUNCED, FAILED)",
          "Subject: 'Your ID.me verification code'",
          "Body: 6-digit code, expiry notice, confirmation of request",
          "Member reminded to check spam/junk",
          "Wallet ACTIVE status re-validated before OTP generation"
        ],
        apis: [
          { name: "POST /persons/{person_id}/wallets/{wallet_id}/emails/{email_id}/verifications/send-otp", type: "new", desc: "Generate OTP, hash, store, transition email to PENDING, deliver" }
        ],
        tables: [
          { name: "graph.email_otps", op: "INSERT", fields: "otp_id, email_id, person_id, otp_hash, salt, expires_at, attempt_count=0, resend_count=1, status='SENT'", reason: "Store hashed OTP" },
          { name: "graph.emails", op: "UPDATE", fields: "email_id, status='PENDING'", reason: "UNVERIFIED → PENDING" },
          { name: "graph.email_delivery_log", op: "INSERT", fields: "log_id, otp_id, email_address, delivery_status='SENT', sent_at", reason: "Track delivery" }
        ],
        ddd: {
          aggregateRoots: ["Wallet — OTP is part of Email lifecycle", "Person — OTP scoped to authenticated person"],
          entities: ["Email — UNVERIFIED → PENDING", "OTPRecord — new entity"],
          valueObjects: ["OTP — hash, salt, expiry", "DeliveryStatus — SENT/DELIVERED/BOUNCED/FAILED", "TTL — 10 min"]
        },
        erd: {
          before: [
            { entity: "Wallet", color: "#1E40AF", fields: [{ k: "wallet_id", v: "W-001" }] },
            { entity: "Email (new)", color: "#F59E0B", fields: [{ k: "email_id", v: "EM-201" }, { k: "status", v: "UNVERIFIED" }, { k: "is_wallet_identifier", v: "false" }] },
            { entity: "Organization (Gmail)", color: "#6B7280", fields: [{ k: "org_id", v: "ORG-GMAIL" }] }
          ],
          after: [
            { entity: "Wallet", color: "#1E40AF", fields: [{ k: "wallet_id", v: "W-001" }] },
            { entity: "Email (new)", color: "#F59E0B", fields: [{ k: "email_id", v: "EM-201" }, { k: "status", v: "PENDING", changed: true }, { k: "is_wallet_identifier", v: "false" }] },
            { entity: "Organization (Gmail)", color: "#6B7280", fields: [{ k: "org_id", v: "ORG-GMAIL" }] },
            { entity: "OTP Record", color: "#059669", isNew: true, fields: [{ k: "otp_id", v: "OTP-501", changed: true }, { k: "otp_hash", v: "sha256(***)", changed: true }, { k: "expires_at", v: "+10 min", changed: true }, { k: "status", v: "SENT", changed: true }] },
            { entity: "Delivery Log", color: "#059669", isNew: true, fields: [{ k: "delivery_status", v: "SENT", changed: true }] }
          ],
          links: { before: ["Wallet --HAS_EMAIL--> Email (new)", "Email --PROVIDED_BY--> Org (Gmail)"], after: ["Wallet --HAS_EMAIL--> Email (new)", "Email --PROVIDED_BY--> Org (Gmail)", "Email --HAS_OTP--> OTP Record", "OTP --LOGGED_IN--> Delivery Log"] }
        }
      },
      {
        id: 5,
        action: "Member enters OTP on the verification screen",
        refScreen: "Screen: Enter Verification Code",
        refDesc: "6-digit input (auto-focused, paste). Countdown timer. Taps 'Verify.'",
        rules: [
          "Input auto-focused, accepts paste",
          "Countdown timer — amber when under 2 minutes",
          "OTP hashed with stored salt and compared — exact match",
          "OTP must not be expired at entry time",
          "Max 5 incorrect attempts per OTP — then invalidated",
          "Resend: up to 3 within rolling 24h — each invalidates prior OTPs",
          "After 3 resends exhausted, link disabled",
          "Email remains PENDING throughout — no revert on failures",
          "All modifications through wallet boundary"
        ],
        apis: [
          { name: "POST /persons/{person_id}/wallets/{wallet_id}/emails/{email_id}/verifications/validate-otp", type: "new", desc: "Validate OTP against hash — success/failure with remaining attempts" },
          { name: "POST /persons/{person_id}/wallets/{wallet_id}/emails/{email_id}/verifications/resend-otp", type: "new", desc: "Invalidate and resend (max 3 per 24h)" }
        ],
        tables: [
          { name: "graph.email_otps", op: "UPDATE", fields: "otp_id, attempt_count, status='VERIFIED', verified_at", reason: "OTP validated" },
          { name: "graph.email_otps", op: "INSERT", fields: "otp_id (new), email_id, otp_hash, salt, expires_at, resend_count++", reason: "New OTP on resend" }
        ],
        ddd: {
          aggregateRoots: ["Wallet — verification scoped within wallet boundary", "Person — possession proof attributed to person"],
          entities: ["Email — PENDING awaiting confirmation", "OTPRecord — consumed on success"],
          valueObjects: ["OTP — validated and consumed", "AttemptCount — max 5", "ResendCount — max 3 per 24h"]
        },
        erd: {
          before: [
            { entity: "Email (new)", color: "#F59E0B", fields: [{ k: "email_id", v: "EM-201" }, { k: "status", v: "PENDING" }] },
            { entity: "OTP Record", color: "#F59E0B", fields: [{ k: "otp_id", v: "OTP-501" }, { k: "status", v: "SENT" }, { k: "attempt_count", v: "0" }] }
          ],
          after: [
            { entity: "Email (new)", color: "#F59E0B", fields: [{ k: "email_id", v: "EM-201" }, { k: "status", v: "PENDING" }] },
            { entity: "OTP Record", color: "#059669", fields: [{ k: "otp_id", v: "OTP-501" }, { k: "status", v: "VERIFIED", changed: true }, { k: "attempt_count", v: "1", changed: true }, { k: "verified_at", v: "2026-02-07T...", changed: true }] }
          ],
          links: { before: ["Email --HAS_OTP--> OTP Record"], after: ["Email --HAS_OTP--> OTP Record"] }
        }
      }
    ]
  },
  {
    name: "Phase 3 — Verification Success & Post-Processing",
    color: "#059669",
    refScreen: "Screens: Email Verified → Primary Swap → Success → Updated Wallet",
    steps: [
      {
        id: 6,
        action: "OTP validated — email marked Verified; becomes wallet identifier",
        refScreen: "Screen: Email Verified (transition)",
        refDesc: "Green checkmark: 'Your email has been verified!'",
        rules: [
          "Email status transitions PENDING → VERIFIED",
          "verified_by and verified_at must be populated on VERIFIED transition",
          "verified_by = 'OTP_POSSESSION_CHECK', verified_at = now()",
          "Verification is synchronous — no eventual consistency",
          "is_wallet_identifier set to true upon verification — any verified email can identify the wallet, independent of primary status",
          "Multiple emails on a wallet can have is_wallet_identifier = true simultaneously — this allows the wallet to be looked up by any verified email",
          "OTP record marked CONSUMED — cannot be reused",
          "If synchronous write fails, transaction rolls back",
          "Email org_id reference preserved through verification"
        ],
        apis: [
          { name: "PUT /persons/{person_id}/wallets/{wallet_id}/emails/{email_id}/verifications/complete", type: "new", desc: "Transition to VERIFIED, set is_wallet_identifier=true, populate verified_by/at" }
        ],
        tables: [
          { name: "graph.emails", op: "UPDATE", fields: "email_id, status='VERIFIED', verified_by='OTP_POSSESSION_CHECK', verified_at=now(), is_wallet_identifier=true", reason: "Email verified and becomes wallet identifier" },
          { name: "graph.wallet_to_emails", op: "UPDATE", fields: "wallet_id, email_id, verification_status='VERIFIED', verified_at", reason: "Edge updated" },
          { name: "graph.email_otps", op: "UPDATE", fields: "otp_id, status='CONSUMED', consumed_at=now()", reason: "OTP consumed" }
        ],
        ddd: {
          aggregateRoots: ["Wallet — email verification is state transition within wallet", "Person — verification linked to identity assurance"],
          entities: ["Email — PENDING→VERIFIED; verified_by/at populated; is_wallet_identifier=true", "OTPRecord — CONSUMED"],
          valueObjects: ["EmailStatus — PENDING→VERIFIED", "VerifiedBy — OTP_POSSESSION_CHECK", "WalletIdentifier — true for all verified emails"]
        },
        erd: {
          before: [
            { entity: "Wallet", color: "#1E40AF", fields: [{ k: "wallet_id", v: "W-001" }] },
            { entity: "Email (new)", color: "#F59E0B", fields: [{ k: "email_id", v: "EM-201" }, { k: "status", v: "PENDING" }, { k: "is_wallet_identifier", v: "false" }, { k: "verified_by", v: "—" }] },
            { entity: "OTP Record", color: "#F59E0B", fields: [{ k: "otp_id", v: "OTP-501" }, { k: "status", v: "VERIFIED" }] },
            { entity: "Wallet→Email Edge", color: "#6B7280", fields: [{ k: "verification_status", v: "PENDING" }] }
          ],
          after: [
            { entity: "Wallet", color: "#1E40AF", fields: [{ k: "wallet_id", v: "W-001" }] },
            { entity: "Email (new)", color: "#059669", fields: [{ k: "email_id", v: "EM-201" }, { k: "status", v: "VERIFIED", changed: true }, { k: "is_wallet_identifier", v: "true", changed: true }, { k: "verified_by", v: "OTP_POSSESSION_CHECK", changed: true }] },
            { entity: "OTP Record", color: "#6B7280", fields: [{ k: "otp_id", v: "OTP-501" }, { k: "status", v: "CONSUMED", changed: true }] },
            { entity: "Wallet→Email Edge", color: "#059669", fields: [{ k: "verification_status", v: "VERIFIED", changed: true }] }
          ],
          links: { before: ["Wallet --HAS_EMAIL--> Email (new)", "Edge --DESCRIBES--> Wallet↔Email", "Email --HAS_OTP--> OTP"], after: ["Wallet --HAS_EMAIL--> Email (new)", "Edge --DESCRIBES--> Wallet↔Email", "Email --HAS_OTP--> OTP"] }
        }
      },
      {
        id: 7,
        action: "Primary email swap — new email promoted, previous primary demoted",
        refScreen: "Screen: Primary Email Updated",
        refDesc: "'Your primary email is now [new address].'",
        rules: [
          "A wallet must have at most one primary email — enforced atomically",
          "Primary swap only if member checked 'Set as primary' AND email is VERIFIED",
          "Atomic promote + demote in single transaction",
          "New email promoted to PRIMARY",
          "Old email demoted to secondary — remains VERIFIED",
          "Both emails retain is_wallet_identifier = true — wallet identifier status is independent of primary status; any verified email can identify the wallet",
          "Confirmation email sent to BOTH old and new primary",
          "Primary swap propagated to notifications, recovery, relying-party",
          "If propagation fails, transaction rolls back",
          "If member did NOT select 'Set as primary,' step skipped",
          "Email org_id preserved through swap"
        ],
        apis: [
          { name: "PUT /persons/{person_id}/wallets/{wallet_id}/emails/{email_id}/set-primary", type: "new", desc: "Atomic swap: promote new, demote old — both keep is_wallet_identifier=true" },
          { name: "POST /persons/{person_id}/notifications/email-primary-change", type: "new", desc: "Notify both old and new primary" }
        ],
        tables: [
          { name: "graph.emails", op: "UPDATE", fields: "email_id (EM-201), is_primary=true, promoted_at=now()", reason: "Promote new — is_wallet_identifier stays true" },
          { name: "graph.emails", op: "UPDATE", fields: "email_id (EM-100), is_primary=false, demoted_at=now()", reason: "Demote old — is_wallet_identifier stays true" },
          { name: "graph.notifications_log", op: "INSERT", fields: "notification_id, type='PRIMARY_EMAIL_CHANGE', old_email, new_email, sent_at", reason: "Log notification" }
        ],
        ddd: {
          aggregateRoots: ["Wallet — enforces one primary; allows multiple wallet identifiers", "Person — primary change affects communication identity"],
          entities: ["Email (new) — promoted to PRIMARY, is_wallet_identifier=true", "Email (old) — demoted, is_wallet_identifier=true (retained)"],
          valueObjects: ["PrimaryFlag — only one true per wallet", "WalletIdentifier — true for ALL verified emails, not just primary"]
        },
        erd: {
          before: [
            { entity: "Wallet", color: "#1E40AF", fields: [{ k: "wallet_id", v: "W-001" }] },
            { entity: "Email (old)", color: "#6B7280", fields: [{ k: "email_id", v: "EM-100" }, { k: "is_primary", v: "true" }, { k: "is_wallet_identifier", v: "true" }, { k: "status", v: "VERIFIED" }] },
            { entity: "Email (new)", color: "#059669", fields: [{ k: "email_id", v: "EM-201" }, { k: "is_primary", v: "false" }, { k: "is_wallet_identifier", v: "true" }, { k: "status", v: "VERIFIED" }] }
          ],
          after: [
            { entity: "Wallet", color: "#1E40AF", fields: [{ k: "wallet_id", v: "W-001" }] },
            { entity: "Email (old—demoted)", color: "#F59E0B", fields: [{ k: "email_id", v: "EM-100" }, { k: "is_primary", v: "false", changed: true }, { k: "is_wallet_identifier", v: "true" }, { k: "status", v: "VERIFIED" }, { k: "demoted_at", v: "2026-02-07T...", changed: true }] },
            { entity: "Email (new ★)", color: "#059669", fields: [{ k: "email_id", v: "EM-201" }, { k: "is_primary", v: "true", changed: true }, { k: "is_wallet_identifier", v: "true" }, { k: "status", v: "VERIFIED" }, { k: "promoted_at", v: "2026-02-07T...", changed: true }] },
            { entity: "Notification Log", color: "#059669", isNew: true, fields: [{ k: "type", v: "PRIMARY_EMAIL_CHANGE", changed: true }, { k: "sent_to_both", v: "true", changed: true }] }
          ],
          links: { before: ["Wallet --HAS_EMAIL(★)--> Email (old)", "Wallet --HAS_EMAIL--> Email (new)"], after: ["Wallet --HAS_EMAIL--> Email (old—demoted)", "Wallet --HAS_EMAIL(★)--> Email (new ★)", "Email (new ★) --NOTIFIED--> Notification Log"] }
        }
      },
      {
        id: 8,
        action: "Success confirmation — member returned to updated Wallet view",
        refScreen: "Screen: Success → Wallet Email List",
        refDesc: "'Your email has been verified and set as your primary email.' Updated wallet view.",
        rules: [
          "Success message contextual: primary set → 'verified and set as primary'",
          "Wallet view refreshes with updated primary designation and verified badges",
          "All emails display: primary (★), classification, status (✅), Organization, wallet identifier (🔑)",
          "Both verified emails show is_wallet_identifier = true — wallet can be looked up by either email",
          "At most one email has PRIMARY designation",
          "Audit record captures complete flow with timestamps",
          "Member can immediately use new email for communications, recovery, login",
          "Email's global uniqueness now fully enforced"
        ],
        apis: [
          { name: "GET /persons/{person_id}/wallets/{wallet_id}/emails", type: "new", desc: "Refresh email list — classification, org, status, is_primary, is_wallet_identifier" },
          { name: "POST /persons/{person_id}/wallets/{wallet_id}/audit-log", type: "new", desc: "Record complete flow audit entry" }
        ],
        tables: [
          { name: "graph.emails", op: "READ", fields: "email_id, email_address, classification, org_id, status, is_primary, is_wallet_identifier, verified_by, verified_at", reason: "Fetch email list" },
          { name: "graph.organizations", op: "READ", fields: "org_id, org_name, org_type", reason: "Resolve org names" },
          { name: "graph.wallet_audit_log", op: "INSERT", fields: "audit_id, wallet_id, person_id, action='EMAIL_ADDED_AND_VERIFIED', email_id, org_id, date_added, verified_at, promoted_at, completed_at", reason: "Audit trail" }
        ],
        ddd: {
          aggregateRoots: ["Wallet — final state: both emails are wallet identifiers", "Person — audit scoped to person", "Organization — displayed alongside email"],
          entities: ["Email — verified, org-linked, optionally primary, always wallet identifier when verified", "AuditEntry — immutable"],
          valueObjects: ["AuditAction — EMAIL_ADDED, EMAIL_VERIFIED, EMAIL_PROMOTED_PRIMARY", "FlowTimestamps — date_added, verified_at, promoted_at, completed_at"]
        },
        erd: {
          before: [
            { entity: "Wallet", color: "#1E40AF", fields: [{ k: "wallet_id", v: "W-001" }] },
            { entity: "Email (new ★)", color: "#059669", fields: [{ k: "email_id", v: "EM-201" }, { k: "is_primary", v: "true" }, { k: "is_wallet_identifier", v: "true" }] },
            { entity: "Email (old)", color: "#6B7280", fields: [{ k: "email_id", v: "EM-100" }, { k: "is_primary", v: "false" }, { k: "is_wallet_identifier", v: "true" }] }
          ],
          after: [
            { entity: "Wallet", color: "#1E40AF", fields: [{ k: "wallet_id", v: "W-001" }] },
            { entity: "Email (new ★)", color: "#059669", fields: [{ k: "email_id", v: "EM-201" }, { k: "is_primary", v: "true" }, { k: "is_wallet_identifier", v: "true" }] },
            { entity: "Email (old)", color: "#6B7280", fields: [{ k: "email_id", v: "EM-100" }, { k: "is_primary", v: "false" }, { k: "is_wallet_identifier", v: "true" }] },
            { entity: "Audit Log", color: "#059669", isNew: true, fields: [{ k: "action", v: "EMAIL_ADDED_AND_VERIFIED", changed: true }, { k: "completed_at", v: "2026-02-07T...", changed: true }] }
          ],
          links: { before: ["Wallet --HAS_EMAIL(★)--> Email (new ★)", "Wallet --HAS_EMAIL--> Email (old)"], after: ["Wallet --HAS_EMAIL(★)--> Email (new ★)", "Wallet --HAS_EMAIL--> Email (old)", "Wallet --AUDIT--> Audit Log"] }
        }
      }
    ]
  }
];

const overallErd = {
  before: [
    { entity: "Person", color: "#3B82F6", fields: [{ k: "person_id", v: "P-001" }] },
    { entity: "Wallet", color: "#1E40AF", fields: [{ k: "wallet_id", v: "W-001" }, { k: "status", v: "ACTIVE" }, { k: "emails", v: "[EM-100]" }] },
    { entity: "Email (old—sole, primary)", color: "#6B7280", fields: [{ k: "email_id", v: "EM-100" }, { k: "address", v: "old@work.com" }, { k: "is_primary", v: "true" }, { k: "is_wallet_identifier", v: "true" }, { k: "status", v: "VERIFIED" }] },
    { entity: "Organization (Acme)", color: "#6B7280", fields: [{ k: "org_id", v: "ORG-ACME" }, { k: "org_type", v: "EMPLOYER" }] },
    { entity: "Organization (Gmail)", color: "#6B7280", fields: [{ k: "org_id", v: "ORG-GMAIL" }, { k: "org_type", v: "EMAIL_PROVIDER" }] }
  ],
  after: [
    { entity: "Person", color: "#3B82F6", fields: [{ k: "person_id", v: "P-001" }] },
    { entity: "Wallet", color: "#1E40AF", fields: [{ k: "wallet_id", v: "W-001" }, { k: "status", v: "ACTIVE" }, { k: "emails", v: "[EM-100, EM-201]", changed: true }] },
    { entity: "Email (old—demoted)", color: "#F59E0B", fields: [{ k: "email_id", v: "EM-100" }, { k: "is_primary", v: "false", changed: true }, { k: "is_wallet_identifier", v: "true" }, { k: "status", v: "VERIFIED" }, { k: "demoted_at", v: "2026-02-07T...", changed: true }] },
    { entity: "Email (new ★ primary)", color: "#059669", isNew: true, fields: [{ k: "email_id", v: "EM-201", changed: true }, { k: "address", v: "new@gmail.com", changed: true }, { k: "is_primary", v: "true", changed: true }, { k: "is_wallet_identifier", v: "true", changed: true }, { k: "status", v: "VERIFIED", changed: true }, { k: "verified_by", v: "OTP_POSSESSION_CHECK", changed: true }] },
    { entity: "Organization (Acme)", color: "#6B7280", fields: [{ k: "org_id", v: "ORG-ACME" }] },
    { entity: "Organization (Gmail)", color: "#6B7280", fields: [{ k: "org_id", v: "ORG-GMAIL" }] },
    { entity: "OTP (consumed)", color: "#6B7280", fields: [{ k: "otp_id", v: "OTP-501" }, { k: "status", v: "CONSUMED" }] },
    { entity: "Audit Log", color: "#059669", isNew: true, fields: [{ k: "action", v: "EMAIL_ADDED_AND_VERIFIED", changed: true }] },
    { entity: "Notification Log", color: "#059669", isNew: true, fields: [{ k: "type", v: "PRIMARY_EMAIL_CHANGE", changed: true }] }
  ],
  links: { before: ["Person --OWNS--> Wallet", "Wallet --HAS_EMAIL(★)--> Email (old)", "Email (old) --PROVIDED_BY--> Org (Acme)"], after: ["Person --OWNS--> Wallet", "Wallet --HAS_EMAIL--> Email (old—demoted)", "Wallet --HAS_EMAIL(★)--> Email (new ★)", "Email (old) --PROVIDED_BY--> Org (Acme)", "Email (new ★) --PROVIDED_BY--> Org (Gmail)", "Email (new ★) --HAS_OTP--> OTP", "Wallet --AUDIT--> Audit Log", "Email (new ★) --NOTIFIED--> Notification Log"] }
};

const rulesSummary = [
  "Wallet must be ACTIVE; Person must be primary owner",
  "Email is globally unique across ALL wallets — duplicates trigger merge/relationship workflow",
  "Email domain must resolve to Organization with org_type = EMAIL_PROVIDER",
  "Email classification (PERSONAL/WORK) auto-detected from Organization org_type, overridable",
  "Only one email per wallet can be PRIMARY — enforced atomically",
  "Primary swap is deferred intent — executes only after OTP verification",
  "Email lifecycle: UNVERIFIED → PENDING → VERIFIED; each transition has rules",
  "On VERIFIED transition, verified_by and verified_at must be populated",
  "is_wallet_identifier set true on verification — all verified emails can identify the wallet, independent of primary",
  "OTP: 6-digit, hashed, 10-min TTL, max 5 attempts, max 3 resends per 24h",
  "All email operations through wallet aggregate boundary only",
  "Unverified emails auto-purge after 30 days"
];
const rulesAll = [];
phases.forEach(p => p.steps.forEach(s => s.rules.forEach(r => { if (!rulesAll.includes(r)) rulesAll.push(r); })));

const seqParticipants = [
  { id: "member", label: "Member", color: "#3B82F6" },
  { id: "ui", label: "Wallet UI", color: "#6366F1" },
  { id: "api", label: "Wallet API", color: "#1E40AF" },
  { id: "graph", label: "Graph", color: "#7C3AED" },
  { id: "org", label: "Org Svc", color: "#B45309" },
  { id: "email", label: "Email Svc", color: "#059669" },
  { id: "notif", label: "Notif", color: "#DC2626" }
];
const seqMessages = [
  { phase: "Phase 1", color: "#1E40AF", msgs: [
    { n:1,from:"member",to:"ui",label:"Taps '+ Add email', enters new@gmail.com",type:"solid" },
    { n:2,from:"ui",to:"api",label:"GET /persons/{id}/wallets/{id}",type:"solid" },
    { n:3,from:"api",to:"graph",label:"READ wallets — validate ACTIVE, primary owner",type:"solid" },
    { n:4,from:"graph",to:"api",label:"✓ Wallet ACTIVE",type:"dashed" },
    { n:5,from:"ui",to:"api",label:"GET /emails/{email}/existence",type:"solid" },
    { n:6,from:"api",to:"graph",label:"READ emails — network-wide check",type:"solid" },
    { n:7,from:"graph",to:"api",label:"✓ Email not found",type:"dashed" },
    { n:8,from:"ui",to:"org",label:"GET /organizations/by-domain/gmail.com",type:"solid" },
    { n:9,from:"org",to:"graph",label:"READ organizations",type:"solid" },
    { n:10,from:"graph",to:"org",label:"ORG-GMAIL, EMAIL_PROVIDER",type:"dashed" },
    { n:11,from:"org",to:"ui",label:"✓ classification=PERSONAL",type:"dashed" },
    { n:12,from:"ui",to:"member",label:"Show form: type=PERSONAL, 'Set as primary' checkbox",type:"dashed" },
    { n:13,from:"member",to:"ui",label:"Checks 'Set as primary', taps 'Add & Verify'",type:"solid" },
    { n:14,from:"ui",to:"api",label:"POST /persons/{id}/wallets/{id}/emails",type:"solid" },
    { n:15,from:"api",to:"graph",label:"INSERT emails (UNVERIFIED), wallet_to_emails, email_to_org",type:"solid" },
    { n:16,from:"graph",to:"api",label:"✓ EM-201 created",type:"dashed" },
  ]},
  { phase: "Phase 2", color: "#7C3AED", msgs: [
    { n:17,from:"api",to:"email",label:"POST .../verifications/send-otp",type:"solid" },
    { n:18,from:"email",to:"graph",label:"INSERT email_otps, UPDATE email→PENDING",type:"solid" },
    { n:19,from:"email",to:"member",label:"📧 OTP email to new@gmail.com",type:"solid",special:true },
    { n:20,from:"email",to:"graph",label:"INSERT email_delivery_log",type:"solid" },
    { n:21,from:"ui",to:"member",label:"Show OTP input, countdown",type:"dashed" },
    { n:22,from:"member",to:"ui",label:"Enters OTP, taps 'Verify'",type:"solid" },
    { n:23,from:"ui",to:"api",label:"POST .../verifications/validate-otp",type:"solid" },
    { n:24,from:"api",to:"graph",label:"READ email_otps — hash compare",type:"solid" },
    { n:25,from:"graph",to:"api",label:"✓ OTP match",type:"dashed" },
  ]},
  { phase: "Phase 3", color: "#059669", msgs: [
    { n:26,from:"api",to:"graph",label:"UPDATE emails VERIFIED, is_wallet_identifier=true, verified_by/at",type:"solid" },
    { n:27,from:"api",to:"graph",label:"UPDATE wallet_to_emails VERIFIED",type:"solid" },
    { n:28,from:"api",to:"graph",label:"UPDATE email_otps CONSUMED",type:"solid" },
    { n:29,from:"ui",to:"member",label:"✅ 'Your email has been verified!'",type:"dashed" },
    { n:30,from:"ui",to:"api",label:"PUT .../set-primary",type:"solid" },
    { n:31,from:"api",to:"graph",label:"UPDATE EM-201 is_primary=true; EM-100 is_primary=false (both keep is_wallet_identifier=true)",type:"solid" },
    { n:32,from:"graph",to:"api",label:"✓ Atomic swap",type:"dashed" },
    { n:33,from:"api",to:"notif",label:"POST .../notifications/email-primary-change",type:"solid" },
    { n:34,from:"notif",to:"member",label:"📧 'Primary changed' → both emails",type:"solid",special:true },
    { n:35,from:"notif",to:"graph",label:"INSERT notifications_log",type:"solid" },
    { n:36,from:"api",to:"graph",label:"INSERT wallet_audit_log",type:"solid" },
    { n:37,from:"ui",to:"member",label:"★ 'Verified & set as primary' → Wallet view",type:"dashed" },
  ]}
];

// UML diagram data
const umlBefore = {
  classes: [
    { name: "Person", color: "#3B82F6", x: 20, y: 10, w: 170, attrs: ["person_id: P-001 «PK»", "session: ACTIVE"] },
    { name: "Wallet", color: "#1E40AF", x: 20, y: 110, w: 170, attrs: ["wallet_id: W-001 «PK»", "status: ACTIVE", "primary_owner: P-001 «FK»"] },
    { name: "Email", color: "#6B7280", x: 250, y: 110, w: 200, attrs: ["email_id: EM-100 «PK»", "address: old@work.com", "classification: WORK", "is_primary: true", "is_wallet_identifier: true", "status: VERIFIED", "verified_by: OTP_POSSESSION", "org_id: ORG-ACME «FK»"] },
    { name: "Organization (Acme)", color: "#B45309", x: 250, y: 10, w: 200, attrs: ["org_id: ORG-ACME «PK»", "org_name: Acme Corp", "org_type: EMPLOYER", "domain: work.com"] },
    { name: "Organization (Gmail)", color: "#B45309", x: 500, y: 10, w: 200, attrs: ["org_id: ORG-GMAIL «PK»", "org_name: Google LLC", "org_type: EMAIL_PROVIDER", "domain: gmail.com"] },
  ],
  rels: [
    { from: [105, 108], to: [105, 112], label: "1 OWNS 1", card: "1──1" },
    { from: [190, 160], to: [250, 160], label: "1 HAS_EMAIL ★", card: "1──*" },
    { from: [350, 108], to: [350, 75], label: "PROVIDED_BY", card: "*──1" },
  ]
};
const umlAfter = {
  classes: [
    { name: "Person", color: "#3B82F6", x: 20, y: 10, w: 155, attrs: ["person_id: P-001 «PK»", "session: ACTIVE"] },
    { name: "Wallet", color: "#1E40AF", x: 20, y: 105, w: 155, attrs: ["wallet_id: W-001 «PK»", "status: ACTIVE", "primary_owner: P-001 «FK»"] },
    { name: "Email (old)", color: "#F59E0B", x: 210, y: 10, w: 195, isChanged: true, attrs: ["email_id: EM-100 «PK»", "address: old@work.com", "classification: WORK", "is_primary: false ⟵ changed", "is_wallet_identifier: true 🔑", "status: VERIFIED", "org_id: ORG-ACME «FK»", "demoted_at: 2026-02-07 ⟵ new"] },
    { name: "Email (new ★)", color: "#059669", x: 210, y: 210, w: 195, isNew: true, attrs: ["email_id: EM-201 «PK»", "address: new@gmail.com", "classification: PERSONAL", "is_primary: true", "is_wallet_identifier: true 🔑", "status: VERIFIED", "verified_by: OTP_POSSESSION", "org_id: ORG-GMAIL «FK»", "promoted_at: 2026-02-07"] },
    { name: "Org (Acme)", color: "#B45309", x: 440, y: 10, w: 160, attrs: ["org_id: ORG-ACME «PK»", "org_type: EMPLOYER"] },
    { name: "Org (Gmail)", color: "#B45309", x: 440, y: 100, w: 160, attrs: ["org_id: ORG-GMAIL «PK»", "org_type: EMAIL_PROVIDER"] },
    { name: "OTP Record", color: "#6B7280", x: 440, y: 200, w: 160, attrs: ["otp_id: OTP-501 «PK»", "status: CONSUMED", "verified_at: 2026-02-07"] },
    { name: "Audit Log", color: "#059669", x: 440, y: 305, w: 160, isNew: true, attrs: ["audit_id «PK»", "action: EMAIL_ADDED...", "completed_at: 2026-02-07"] },
    { name: "Notification Log", color: "#DC2626", x: 210, y: 410, w: 195, isNew: true, attrs: ["notification_id «PK»", "type: PRIMARY_CHANGE", "sent_to: both emails"] },
  ],
  rels: [
    { from: [97, 103], to: [97, 107], label: "1──1 OWNS" },
    { from: [175, 130], to: [210, 65], label: "1──* HAS_EMAIL" },
    { from: [175, 155], to: [210, 265], label: "1──* HAS_EMAIL(★)" },
    { from: [405, 65], to: [440, 40], label: "*──1 PROVIDED_BY" },
    { from: [405, 265], to: [440, 130], label: "*──1 PROVIDED_BY" },
    { from: [405, 290], to: [440, 235], label: "1──1 HAS_OTP" },
    { from: [175, 175], to: [210, 440], label: "NOTIFIED_VIA" },
    { from: [97, 200], to: [440, 340], label: "1──* AUDIT" },
  ]
};

const Badge = ({ text, color }) => <span style={{ display:"inline-block",padding:"2px 8px",borderRadius:"4px",fontSize:"11px",fontWeight:600,backgroundColor:color,color:"#fff",marginRight:"6px",whiteSpace:"nowrap" }}>{text}</span>;
const OpBadge = ({ op }) => { const c={READ:"#6B7280",INSERT:"#059669",UPDATE:"#D97706"}; return <Badge text={op} color={c[op]||"#6B7280"} />; };
const TypeBadge = ({ type }) => <Badge text={type.toUpperCase()} color={type==="new"?"#DC2626":"#3B82F6"} />;
const DDDBadge = ({ type }) => { const c={"Aggregate Root":"#16A34A",Entity:"#CA8A04","Value Object":"#DC2626"}; return <Badge text={type} color={c[type]} />; };
const ErdBox = ({ entity,color,fields,isNew }) => (
  <div style={{ border:`2px solid ${color}`,borderRadius:"6px",marginBottom:"8px",overflow:"hidden",backgroundColor:isNew?"#F0FDF4":"#fff" }}>
    <div style={{ backgroundColor:color,color:"#fff",padding:"4px 8px",fontSize:"11px",fontWeight:700,display:"flex",alignItems:"center",gap:"6px" }}>
      {isNew && <span style={{ backgroundColor:"#fff",color,padding:"0 4px",borderRadius:"3px",fontSize:"9px",fontWeight:800 }}>NEW</span>}{entity}
    </div>
    {fields.map((f,i) => <div key={i} style={{ display:"flex",borderBottom:i<fields.length-1?"1px solid #E5E7EB":"none",fontSize:"10px" }}>
      <div style={{ padding:"3px 6px",fontWeight:600,color:"#374151",width:"45%",backgroundColor:f.changed?"#FEF9C3":"transparent",borderRight:"1px solid #E5E7EB" }}>{f.k}</div>
      <div style={{ padding:"3px 6px",color:f.changed?"#B45309":"#6B7280",fontWeight:f.changed?600:400,width:"55%",backgroundColor:f.changed?"#FEF9C3":"transparent" }}>{f.v}</div>
    </div>)}
  </div>
);
const LinkLine = ({ text,isNew }) => <div style={{ fontSize:"10px",fontFamily:"monospace",color:isNew?"#059669":"#6B7280",padding:"2px 0",display:"flex",alignItems:"center",gap:"4px" }}>{isNew&&<span style={{ backgroundColor:"#D1FAE5",color:"#059669",padding:"0 3px",borderRadius:"2px",fontSize:"8px",fontWeight:700 }}>+</span>}<span>{text}</span></div>;
const ErdPanel = ({ before,after,links,title }) => {
  const bSet=new Set(links?.before||[]);const newLinks=[...(new Set(links?.after||[]))].filter(l=>!bSet.has(l));
  return <div style={{ marginBottom:"14px" }}>
    <h3 style={{ fontSize:"12px",fontWeight:700,color:"#111",marginBottom:"8px",textTransform:"uppercase",letterSpacing:"0.5px" }}>🗂️ {title||"Entity State — Before & After"}</h3>
    <div style={{ display:"flex",gap:"12px" }}>
      <div style={{ flex:1 }}>
        <div style={{ fontSize:"11px",fontWeight:700,color:"#6B7280",textTransform:"uppercase",textAlign:"center",padding:"4px",backgroundColor:"#F3F4F6",borderRadius:"4px",marginBottom:"6px" }}>⬅ Before</div>
        {before.map((e,i)=><ErdBox key={i} {...e} />)}
        {links?.before?.length>0&&<div style={{ border:"1px dashed #D1D5DB",borderRadius:"4px",padding:"6px 8px",marginTop:"6px",backgroundColor:"#F9FAFB" }}>
          <div style={{ fontSize:"9px",fontWeight:700,color:"#9CA3AF",marginBottom:"4px",textTransform:"uppercase" }}>Relationships</div>
          {links.before.map((l,i)=><LinkLine key={i} text={l} />)}
        </div>}
      </div>
      <div style={{ display:"flex",alignItems:"center",fontSize:"20px",color:"#D1D5DB",paddingTop:"24px" }}>→</div>
      <div style={{ flex:1 }}>
        <div style={{ fontSize:"11px",fontWeight:700,color:"#059669",textTransform:"uppercase",textAlign:"center",padding:"4px",backgroundColor:"#F0FDF4",borderRadius:"4px",marginBottom:"6px" }}>After ➡</div>
        {after.map((e,i)=><ErdBox key={i} {...e} />)}
        {links?.after?.length>0&&<div style={{ border:"1px dashed #BBF7D0",borderRadius:"4px",padding:"6px 8px",marginTop:"6px",backgroundColor:"#F0FDF4" }}>
          <div style={{ fontSize:"9px",fontWeight:700,color:"#059669",marginBottom:"4px",textTransform:"uppercase" }}>Relationships</div>
          {links.after.map((l,i)=><LinkLine key={i} text={l} isNew={newLinks.includes(l)} />)}
        </div>}
      </div>
    </div>
    <div style={{ marginTop:"6px",display:"flex",gap:"12px",fontSize:"10px",color:"#9CA3AF",flexWrap:"wrap" }}>
      <span>🟡 Yellow=changed</span><span>🟢 NEW=created</span><span style={{ fontFamily:"monospace",color:"#059669" }}>+ = new rel</span>
    </div>
  </div>;
};
const SeqDiagram = () => {
  const pIdx={};seqParticipants.forEach((p,i)=>{pIdx[p.id]=i;});const colW=100;const hdrH=44;const rowH=34;const totalW=seqParticipants.length*colW;const cx=id=>pIdx[id]*colW+colW/2;let y=hdrH+10;const r=[];
  seqMessages.forEach((g,gi)=>{
    r.push(<g key={`ph-${gi}`}><rect x={0} y={y-4} width={totalW} height={22} rx={4} fill={g.color} opacity={0.1}/><text x={totalW/2} y={y+10} textAnchor="middle" fontSize={9} fontWeight={700} fill={g.color}>{g.phase}</text></g>);y+=28;
    g.msgs.forEach(m=>{const x1=cx(m.from);const x2=cx(m.to);const aY=y+6;const isDash=m.type==="dashed";const mc=m.special?"#DC2626":isDash?"#9CA3AF":"#374151";const isL=x2<x1;
      if(x1===x2){r.push(<g key={`m-${m.n}`}><path d={`M${x1} ${aY} C${x1+30} ${aY} ${x1+30} ${aY+12} ${x1} ${aY+12}`} fill="none" stroke={mc} strokeWidth={1.2} strokeDasharray={isDash?"3 2":""}/><text x={x1+34} y={aY+9} fontSize={7} fill={mc}>{m.n}. {m.label}</text></g>);}
      else{const lx=Math.min(x1,x2)+Math.abs(x2-x1)/2;r.push(<g key={`m-${m.n}`}><line x1={x1} y1={aY} x2={x2} y2={aY} stroke={mc} strokeWidth={1.2} strokeDasharray={isDash?"3 2":""}/><polygon points={`${x2},${aY} ${x2+(isL?5:-5)},${aY-3} ${x2+(isL?5:-5)},${aY+3}`} fill={mc}/><text x={lx} y={aY-4} textAnchor="middle" fontSize={6.5} fill={mc}>{m.n}. {m.label.length>55?m.label.slice(0,52)+"…":m.label}</text></g>);}
      y+=rowH;});y+=6;});
  return <div style={{ overflowX:"auto" }}><svg width={totalW+10} height={y+10} style={{ fontFamily:"-apple-system,sans-serif" }}>
    {seqParticipants.map((p,i)=><g key={p.id}><rect x={i*colW+6} y={3} width={colW-12} height={30} rx={5} fill={p.color}/><text x={i*colW+colW/2} y={22} textAnchor="middle" fill="#fff" fontSize={8} fontWeight={700}>{p.label}</text><line x1={i*colW+colW/2} y1={33} x2={i*colW+colW/2} y2={y+5} stroke={p.color} strokeWidth={1} strokeDasharray="3 2" opacity={0.25}/></g>)}
    {r}</svg></div>;
};
const UmlClassBox = ({ cls, scale = 1 }) => {
  const attrH = 15;
  const hdrH = 22;
  const h = hdrH + cls.attrs.length * attrH + 4;
  return <g>
    <rect x={cls.x * scale} y={cls.y * scale} width={cls.w * scale} height={h * scale} rx={4} fill={cls.isNew ? "#F0FDF4" : cls.isChanged ? "#FFFBEB" : "#fff"} stroke={cls.color} strokeWidth={cls.isNew || cls.isChanged ? 2.5 : 1.5} />
    <rect x={cls.x * scale} y={cls.y * scale} width={cls.w * scale} height={hdrH * scale} rx={4} fill={cls.color} />
    <rect x={cls.x * scale} y={(cls.y + hdrH - 4) * scale} width={cls.w * scale} height={4 * scale} fill={cls.color} />
    <text x={(cls.x + cls.w / 2) * scale} y={(cls.y + 15) * scale} textAnchor="middle" fill="#fff" fontSize={9 * scale} fontWeight={700}>{cls.name}</text>
    {cls.attrs.map((a, i) => {
      const isChanged = a.includes("⟵");
      return <text key={i} x={(cls.x + 6) * scale} y={(cls.y + hdrH + 12 + i * attrH) * scale} fontSize={7.5 * scale} fill={isChanged ? "#B45309" : "#374151"} fontWeight={isChanged ? 600 : 400}>{a}</text>;
    })}
  </g>;
};
const UmlDiagram = ({ data, title, h }) => (
  <div style={{ marginBottom: "16px" }}>
    <div style={{ fontSize: "12px", fontWeight: 700, color: "#374151", marginBottom: "6px" }}>{title}</div>
    <div style={{ border: "1px solid #E5E7EB", borderRadius: "8px", padding: "8px", backgroundColor: "#FAFAFA", overflowX: "auto" }}>
      <svg width={660} height={h} style={{ fontFamily: "-apple-system,sans-serif" }}>
        {data.classes.map((c, i) => <UmlClassBox key={i} cls={c} />)}
        {data.rels.map((r, i) => <g key={`r-${i}`}>
          <line x1={r.from[0]} y1={r.from[1]} x2={r.to[0]} y2={r.to[1]} stroke="#9CA3AF" strokeWidth={1.2} />
          <text x={(r.from[0] + r.to[0]) / 2 + 4} y={(r.from[1] + r.to[1]) / 2 - 3} fontSize={7} fill="#6B7280" fontWeight={600}>{r.label}</text>
        </g>)}
        <text x={5} y={h - 5} fontSize={7} fill="#9CA3AF">🔑 = wallet identifier (both verified emails can identify wallet)</text>
      </svg>
    </div>
  </div>
);

export default function App() {
  const [sel,setSel]=useState(null);const [view,setView]=useState("steps");
  const allSteps=phases.flatMap(p=>p.steps);const step=view==="steps"&&sel!==null?allSteps.find(s=>s.id===sel):null;
  const nav=(v,color,icon,label)=><div onClick={()=>{setView(v);setSel(null);}} style={{ padding:"10px",borderRadius:"8px",cursor:"pointer",marginTop:"8px",border:view===v?`2px solid ${color}`:`2px dashed ${color}`,backgroundColor:view===v?`${color}11`:"#FAFAFA",textAlign:"center" }}><span style={{ fontSize:"12px",fontWeight:700,color }}>{icon} {label}</span></div>;

  return <div style={{ display:"flex",height:"100vh",fontFamily:"-apple-system,BlinkMacSystemFont,sans-serif",fontSize:"13px" }}>
    <div style={{ width:"42%",overflowY:"auto",borderRight:"2px solid #E5E7EB",padding:"16px",backgroundColor:"#FAFAFA" }}>
      <h2 style={{ fontSize:"15px",fontWeight:700,marginBottom:"4px",color:"#111" }}>Add Email to Wallet — Happy Path</h2>
      <p style={{ fontSize:"11px",color:"#6B7280",marginBottom:"8px" }}>Member adds email, verifies via OTP, optionally sets as primary. Click any step →</p>
      <div style={{ display:"flex",gap:"8px",marginBottom:"16px",flexWrap:"wrap" }}><DDDBadge type="Aggregate Root"/><DDDBadge type="Entity"/><DDDBadge type="Value Object"/><TypeBadge type="new"/></div>
      {phases.map((phase,pi)=><div key={pi} style={{ marginBottom:"16px" }}>
        <div style={{ fontSize:"12px",fontWeight:700,color:"#fff",backgroundColor:phase.color,padding:"6px 10px",borderRadius:"6px",marginBottom:"2px" }}>{phase.name}</div>
        <div style={{ fontSize:"10px",color:"#6B7280",padding:"2px 10px 6px",fontStyle:"italic" }}>{phase.refScreen}</div>
        {phase.steps.map(s=><div key={s.id} onClick={()=>{setSel(s.id);setView("steps");}} style={{ padding:"8px 10px",marginBottom:"4px",borderRadius:"6px",cursor:"pointer",border:sel===s.id&&view==="steps"?"2px solid #3B82F6":"1px solid #E5E7EB",backgroundColor:sel===s.id&&view==="steps"?"#EFF6FF":"#fff",transition:"all 0.15s" }}>
          <div style={{ display:"flex",alignItems:"flex-start",gap:"8px" }}>
            <span style={{ minWidth:"22px",height:"22px",borderRadius:"50%",backgroundColor:sel===s.id&&view==="steps"?"#3B82F6":"#D1D5DB",color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",fontSize:"11px",fontWeight:700,flexShrink:0 }}>{s.id}</span>
            <span style={{ fontSize:"12px",color:"#374151",lineHeight:"1.4" }}>{s.action}</span>
          </div>
        </div>)}
      </div>)}
      {nav("overall","#7C3AED","🗺️","Overall ERD")}
      {nav("rules","#B45309","📋","All Rules")}
      {nav("sequence","#0E7490","🔀","Sequence Diagram")}
      {nav("uml","#6D28D9","📐","UML Class Diagram")}
    </div>
    <div style={{ flex:1,overflowY:"auto",padding:"16px",backgroundColor:"#fff" }}>
      {view==="uml"?<div>
        <div style={{ backgroundColor:"#F5F3FF",border:"1px solid #DDD6FE",borderRadius:"8px",padding:"12px",marginBottom:"16px" }}>
          <div style={{ fontSize:"14px",fontWeight:700,color:"#5B21B6",marginBottom:"4px" }}>📐 UML Class Diagram — Before & After</div>
          <div style={{ fontSize:"11px",color:"#6B21A8",lineHeight:"1.5" }}>Entity classes, attributes, and relationships. Note: <b>is_wallet_identifier</b> (🔑) is true for ALL verified emails — both old and new can identify the wallet.</div>
        </div>
        <UmlDiagram data={umlBefore} title="⬅ BEFORE — Single email, single primary" h={280} />
        <UmlDiagram data={umlAfter} title="AFTER ➡ — Two emails, both wallet identifiers, new is primary" h={480} />
        <div style={{ backgroundColor:"#FFFBEB",border:"1px solid #FDE68A",borderRadius:"8px",padding:"12px",marginTop:"8px" }}>
          <div style={{ fontSize:"11px",fontWeight:700,color:"#92400E",marginBottom:"6px" }}>Key Differences</div>
          <ul style={{ margin:0,paddingLeft:"16px",fontSize:"11px",color:"#78350F",lineHeight:"1.6" }}>
            <li><b>is_primary</b> — Only ONE email can be true. Old email demoted to false.</li>
            <li><b>is_wallet_identifier 🔑</b> — Both verified emails are true. Wallet can be looked up by either email address.</li>
            <li><b>New entities</b> — Email (EM-201), OTP Record, Audit Log, Notification Log added.</li>
            <li><b>New relationships</b> — Wallet→Email(new), Email(new)→Org(Gmail), Email→OTP, Wallet→Audit.</li>
          </ul>
        </div>
      </div>
      :view==="sequence"?<div>
        <div style={{ backgroundColor:"#ECFEFF",border:"1px solid #A5F3FC",borderRadius:"8px",padding:"12px",marginBottom:"16px" }}>
          <div style={{ fontSize:"14px",fontWeight:700,color:"#0E7490",marginBottom:"4px" }}>🔀 Sequence Diagram</div>
          <div style={{ fontSize:"11px",color:"#155E75" }}>37 messages across 3 phases. Every API call, graph write, and interaction.</div>
        </div>
        <div style={{ display:"flex",gap:"8px",marginBottom:"12px",flexWrap:"wrap" }}>{seqParticipants.map(p=><span key={p.id} style={{ display:"inline-flex",alignItems:"center",gap:"4px",fontSize:"10px" }}><span style={{ width:"10px",height:"10px",borderRadius:"2px",backgroundColor:p.color,display:"inline-block" }}/><span style={{ fontWeight:600,color:"#374151" }}>{p.label}</span></span>)}</div>
        <div style={{ border:"1px solid #E5E7EB",borderRadius:"8px",padding:"8px",backgroundColor:"#FAFAFA" }}><SeqDiagram/></div>
        <div style={{ marginTop:"8px",display:"flex",gap:"16px",fontSize:"10px",color:"#9CA3AF" }}><span>── Request</span><span>╌╌ Response</span><span style={{ color:"#DC2626" }}>● Email delivery</span></div>
      </div>
      :view==="rules"?<div>
        <div style={{ backgroundColor:"#FFFBEB",border:"1px solid #FDE68A",borderRadius:"8px",padding:"12px",marginBottom:"16px" }}>
          <div style={{ fontSize:"14px",fontWeight:700,color:"#92400E",marginBottom:"4px" }}>📋 Business & Invariant Rules</div>
          <div style={{ fontSize:"11px",color:"#78350F" }}>All rules across Steps 1–8.</div>
        </div>
        <div style={{ marginBottom:"20px" }}>
          <h3 style={{ fontSize:"13px",fontWeight:700,color:"#111",marginBottom:"10px",borderBottom:"2px solid #FDE68A",paddingBottom:"6px" }}>List 1 — Key Invariants</h3>
          <div style={{ border:"1px solid #E5E7EB",borderRadius:"6px",padding:"12px",backgroundColor:"#FFF7ED" }}>
            {rulesSummary.map((r,i)=><div key={i} style={{ display:"flex",alignItems:"flex-start",gap:"8px",marginBottom:"8px" }}>
              <span style={{ minWidth:"22px",height:"22px",borderRadius:"50%",backgroundColor:"#B45309",color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",fontSize:"10px",fontWeight:700,flexShrink:0 }}>{i+1}</span>
              <span style={{ fontSize:"12px",color:"#374151",lineHeight:"1.5",fontWeight:600 }}>{r}</span>
            </div>)}
          </div>
        </div>
        <h3 style={{ fontSize:"13px",fontWeight:700,color:"#111",marginBottom:"10px",borderBottom:"2px solid #FDE68A",paddingBottom:"6px" }}>List 2 — All Rules by Step</h3>
        {phases.map((p,pi)=><div key={pi} style={{ marginBottom:"16px" }}>
          <div style={{ fontSize:"12px",fontWeight:700,color:"#fff",backgroundColor:p.color,padding:"6px 10px",borderRadius:"6px",marginBottom:"8px" }}>{p.name}</div>
          {p.steps.map(s=><div key={s.id} style={{ marginBottom:"12px",border:"1px solid #E5E7EB",borderRadius:"6px",overflow:"hidden" }}>
            <div style={{ backgroundColor:"#F3F4F6",padding:"6px 10px",fontSize:"11px",fontWeight:700,color:"#374151" }}>Step {s.id}: {s.action}</div>
            <ul style={{ margin:0,padding:"8px 10px 8px 28px",listStyleType:"disc" }}>{s.rules.map((r,i)=><li key={i} style={{ fontSize:"11px",color:"#374151",marginBottom:"4px",lineHeight:"1.5" }}>{r}</li>)}</ul>
          </div>)}
        </div>)}
      </div>
      :view==="overall"?<div>
        <div style={{ backgroundColor:"#F5F3FF",border:"1px solid #DDD6FE",borderRadius:"8px",padding:"12px",marginBottom:"16px" }}>
          <div style={{ fontSize:"14px",fontWeight:700,color:"#5B21B6",marginBottom:"4px" }}>🗺️ Overall Entity State</div>
          <div style={{ fontSize:"11px",color:"#6B21A8" }}>Complete before/after across Steps 1–8. Note both emails retain is_wallet_identifier=true.</div>
        </div>
        <ErdPanel before={overallErd.before} after={overallErd.after} links={overallErd.links} title="Complete Flow — Before & After" />
        <div style={{ backgroundColor:"#FFFBEB",border:"1px solid #FDE68A",borderRadius:"8px",padding:"12px",marginTop:"12px" }}>
          <div style={{ fontSize:"11px",fontWeight:700,color:"#92400E",marginBottom:"6px" }}>Summary</div>
          <ul style={{ margin:0,paddingLeft:"16px",fontSize:"11px",color:"#78350F",lineHeight:"1.6" }}>
            <li><b>Email (EM-201)</b> — Created→verified→primary; is_wallet_identifier=true</li>
            <li><b>Email (EM-100)</b> — Demoted from primary; <b>is_wallet_identifier stays true</b></li>
            <li><b>Wallet</b> — Two emails; both are wallet identifiers; one is primary</li>
            <li><b>New entities</b> — OTP Record, Audit Log, Notification Log</li>
            <li><b>Person, Organizations</b> — Unchanged</li>
          </ul>
        </div>
      </div>
      :!step?<div style={{ display:"flex",alignItems:"center",justifyContent:"center",height:"100%",color:"#9CA3AF" }}><div style={{ textAlign:"center" }}><div style={{ fontSize:"36px",marginBottom:"8px" }}>←</div><div style={{ fontSize:"14px" }}>Click a step to view details</div></div></div>
      :<div>
        <div style={{ backgroundColor:"#FDF4FF",border:"1px solid #E9D5FF",borderRadius:"8px",padding:"12px",marginBottom:"12px" }}>
          <div style={{ fontSize:"11px",fontWeight:700,color:"#7C3AED",marginBottom:"4px",textTransform:"uppercase",letterSpacing:"0.5px" }}>📱 Reference Screen</div>
          <div style={{ fontSize:"12px",fontWeight:600,color:"#581C87",marginBottom:"4px" }}>{step.refScreen}</div>
          <div style={{ fontSize:"11px",color:"#6B21A8",lineHeight:"1.5" }}>{step.refDesc}</div>
        </div>
        <div style={{ backgroundColor:"#F0F9FF",border:"1px solid #BAE6FD",borderRadius:"8px",padding:"12px",marginBottom:"12px" }}>
          <div style={{ fontSize:"11px",fontWeight:600,color:"#0369A1",marginBottom:"2px" }}>STEP {step.id}</div>
          <div style={{ fontSize:"13px",fontWeight:600,color:"#0C4A6E" }}>{step.action}</div>
        </div>
        <div style={{ marginBottom:"14px" }}>
          <h3 style={{ fontSize:"12px",fontWeight:700,color:"#111",marginBottom:"8px",textTransform:"uppercase",letterSpacing:"0.5px" }}>📋 Business & Invariant Rules</h3>
          <div style={{ border:"1px solid #E5E7EB",borderRadius:"6px",padding:"10px 10px 10px 12px",backgroundColor:"#FFFBEB" }}>
            <ul style={{ margin:0,paddingLeft:"16px",listStyleType:"disc" }}>{step.rules.map((r,i)=><li key={i} style={{ fontSize:"12px",color:"#374151",marginBottom:"6px",lineHeight:"1.5" }}>{r}</li>)}</ul>
          </div>
        </div>
        <div style={{ marginBottom:"14px" }}>
          <h3 style={{ fontSize:"12px",fontWeight:700,color:"#111",marginBottom:"8px",textTransform:"uppercase",letterSpacing:"0.5px" }}>🧩 Domain Model (DDD)</h3>
          <div style={{ border:"1px solid #E5E7EB",borderRadius:"6px",padding:"10px",backgroundColor:"#F0FDF4" }}>
            {step.ddd.aggregateRoots.map((a,i)=><div key={`ar-${i}`} style={{ marginBottom:"5px",display:"flex",alignItems:"flex-start",gap:"6px" }}><DDDBadge type="Aggregate Root"/><span style={{ fontSize:"11px",color:"#374151",lineHeight:"1.5" }}>{a}</span></div>)}
            {step.ddd.entities.map((e,i)=><div key={`en-${i}`} style={{ marginBottom:"5px",display:"flex",alignItems:"flex-start",gap:"6px" }}><DDDBadge type="Entity"/><span style={{ fontSize:"11px",color:"#374151",lineHeight:"1.5" }}>{e}</span></div>)}
            {step.ddd.valueObjects.map((v,i)=><div key={`vo-${i}`} style={{ marginBottom:i<step.ddd.valueObjects.length-1?"5px":0,display:"flex",alignItems:"flex-start",gap:"6px" }}><DDDBadge type="Value Object"/><span style={{ fontSize:"11px",color:"#374151",lineHeight:"1.5" }}>{v}</span></div>)}
          </div>
        </div>
        <div style={{ marginBottom:"14px" }}>
          <h3 style={{ fontSize:"12px",fontWeight:700,color:"#111",marginBottom:"8px",textTransform:"uppercase",letterSpacing:"0.5px" }}>🔌 APIs Invoked</h3>
          {step.apis.map((a,i)=><div key={i} style={{ border:"1px solid #E5E7EB",borderRadius:"6px",padding:"8px 10px",marginBottom:"6px",backgroundColor:"#FAFAFA" }}>
            <div style={{ display:"flex",alignItems:"center",gap:"6px",marginBottom:"4px",flexWrap:"wrap" }}><TypeBadge type={a.type}/><code style={{ fontSize:"11px",fontWeight:600,color:"#1E293B",wordBreak:"break-all" }}>{a.name}</code></div>
            <div style={{ fontSize:"11px",color:"#6B7280" }}>{a.desc}</div>
          </div>)}
        </div>
        <div style={{ marginBottom:"14px" }}>
          <h3 style={{ fontSize:"12px",fontWeight:700,color:"#111",marginBottom:"8px",textTransform:"uppercase",letterSpacing:"0.5px" }}>🗄️ Data Model Changes</h3>
          <table style={{ width:"100%",borderCollapse:"collapse",fontSize:"11px" }}>
            <thead><tr style={{ backgroundColor:"#F3F4F6" }}>
              <th style={{ textAlign:"left",padding:"6px 8px",borderBottom:"2px solid #D1D5DB",fontWeight:700 }}>Table</th>
              <th style={{ textAlign:"left",padding:"6px 8px",borderBottom:"2px solid #D1D5DB",fontWeight:700,width:"60px" }}>Op</th>
              <th style={{ textAlign:"left",padding:"6px 8px",borderBottom:"2px solid #D1D5DB",fontWeight:700 }}>Fields</th>
              <th style={{ textAlign:"left",padding:"6px 8px",borderBottom:"2px solid #D1D5DB",fontWeight:700 }}>Reason</th>
            </tr></thead>
            <tbody>{step.tables.map((t,i)=><tr key={i} style={{ borderBottom:"1px solid #E5E7EB" }}>
              <td style={{ padding:"6px 8px",fontWeight:600,color:"#7C3AED" }}>{t.name}</td>
              <td style={{ padding:"6px 8px" }}><OpBadge op={t.op}/></td>
              <td style={{ padding:"6px 8px" }}><code style={{ fontSize:"10px",color:"#374151",wordBreak:"break-all" }}>{t.fields}</code></td>
              <td style={{ padding:"6px 8px",color:"#6B7280" }}>{t.reason}</td>
            </tr>)}</tbody>
          </table>
          <div style={{ marginTop:"10px",display:"flex",gap:"12px",fontSize:"10px",color:"#9CA3AF" }}>
            <span>🟣 graph.* = Graph Platform</span>
            <span style={{ marginLeft:"auto" }}><span style={{ backgroundColor:"#6B7280",color:"#fff",padding:"1px 5px",borderRadius:"3px",marginRight:"4px" }}>READ</span><span style={{ backgroundColor:"#059669",color:"#fff",padding:"1px 5px",borderRadius:"3px",marginRight:"4px" }}>INSERT</span><span style={{ backgroundColor:"#D97706",color:"#fff",padding:"1px 5px",borderRadius:"3px" }}>UPDATE</span></span>
          </div>
        </div>
        <ErdPanel before={step.erd.before} after={step.erd.after} links={step.erd.links} />
      </div>}
    </div>
  </div>;
}
