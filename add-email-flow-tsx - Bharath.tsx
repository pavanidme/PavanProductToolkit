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
          "All emails must be added, modified, or removed only through the wallet boundary",
          "Person must be the primary owner of the wallet — shared users cannot add emails",
          "Email must be in valid format (user@domain.tld) — client-side regex validates before server submission",
          "Email comparison is case-insensitive — system normalizes to lowercase before any check",
          "Email must be globally unique across all wallets in the network — system performs a network-wide uniqueness check",
          "If the email exists on another wallet, addition is blocked unless explicitly part of a wallet-sharing relationship",
          "If a duplicate is detected, the system must initiate a merge or relationship-establishment workflow",
          "Email domain must resolve to a known Organization entity (e.g., gmail.com → Google LLC)",
          "The resolved Organization must have org_type = EMAIL_PROVIDER — only EMAIL_PROVIDER organizations can provide email addresses",
          "If domain resolves to an Organization with a different org_type (e.g., GOVERNMENT, TELECOM), addition is blocked",
          "If domain is unrecognized, a placeholder Organization is created pending classification",
          "Email must reference its providing Organization via org_id — persisted at creation time",
          "Input field auto-focuses on expand and trims leading/trailing whitespace on blur"
        ],
        apis: [
          { name: "GET /v1/persons/{person_id}/wallets/{wallet_id}", type: "new", desc: "Validate wallet is ACTIVE, belongs to authenticated member, and member is primary owner" },
          { name: "GET /v1/persons/{person_id}/wallets/{wallet_id}/emails", type: "new", desc: "Fetch current email list to check for self-duplicates on this wallet" },
          { name: "GET /v1/identifiers/resolve/{emailId}", type: "existing", desc: "Resolve email to Person and Organization identifiers" },
          { name: "GET /v1/organizations/{orgUuid}/domains", type: "existing", desc: "Match email domain to Organization domain and validate org_type = EMAIL_PROVIDER" },
          { name: "POST /v1/verifications/emails", type: "existing", desc: "Perform possession check of email through email verification service" },
          { name: "POST /v1/emails/{emailId}", type: "new", desc: "Create email in the system associated with Person" }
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
            { entity: "Email (existing primary)", color: "#6B7280", fields: [{ k: "email_id", v: "EM-100" }, { k: "address", v: "old@work.com" }, { k: "is_primary", v: "true" }, { k: "status", v: "VERIFIED" }, { k: "org_id", v: "ORG-ACME" }] },
            { entity: "Organization (Gmail)", color: "#6B7280", fields: [{ k: "org_id", v: "ORG-GMAIL" }, { k: "org_type", v: "EMAIL_PROVIDER" }, { k: "domain", v: "gmail.com" }] },
            { entity: "Organization (Acme)", color: "#6B7280", fields: [{ k: "org_id", v: "ORG-ACME" }, { k: "org_type", v: "EMPLOYER" }, { k: "domain", v: "work.com" }] }
          ],
          afterSame: true,
          after: [
            { entity: "Person", color: "#3B82F6", fields: [{ k: "person_id", v: "P-001" }, { k: "session", v: "ACTIVE" }] },
            { entity: "Wallet", color: "#1E40AF", fields: [{ k: "wallet_id", v: "W-001" }, { k: "status", v: "ACTIVE" }, { k: "primary_owner", v: "P-001" }] },
            { entity: "Email (existing primary)", color: "#6B7280", fields: [{ k: "email_id", v: "EM-100" }, { k: "address", v: "old@work.com" }, { k: "is_primary", v: "true" }, { k: "status", v: "VERIFIED" }, { k: "org_id", v: "ORG-ACME" }] },
            { entity: "Organization (Gmail)", color: "#6B7280", fields: [{ k: "org_id", v: "ORG-GMAIL" }, { k: "org_type", v: "EMAIL_PROVIDER" }, { k: "domain", v: "gmail.com" }] },
            { entity: "Organization (Acme)", color: "#6B7280", fields: [{ k: "org_id", v: "ORG-ACME" }, { k: "org_type", v: "EMPLOYER" }, { k: "domain", v: "work.com" }] },
            { entity: "✅ Validation Pass", color: "#059669", isNew: true, fields: [{ k: "format", v: "PASS", changed: true }, { k: "duplicate", v: "PASS", changed: true }, { k: "org_resolved", v: "ORG-GMAIL", changed: true }, { k: "org_type_valid", v: "true", changed: true }] }
          ],
          links: {
            before: ["Person --OWNS--> Wallet", "Wallet --HAS_EMAIL--> Email (existing)", "Email (existing) --PROVIDED_BY--> Organization (Acme)"],
            after: ["Person --OWNS--> Wallet", "Wallet --HAS_EMAIL--> Email (existing)", "Email (existing) --PROVIDED_BY--> Organization (Acme)", "Validation Pass --RESOLVED_ORG--> Organization (Gmail)"]
          }
        }
      },
      {
        id: 2,
        action: "System auto-detects email type (Personal or Work) based on domain and Organization",
        refScreen: "Screen: Email Type Detection",
        refDesc: "System checks the domain against the Organization registry. A radio button group appears with 'Personal' and 'Work / School' options. The appropriate option is auto-selected.",
        rules: [
          "Email must have a classification — one of PERSONAL or WORK; no email can exist without a classification",
          "System resolves the email domain to an Organization entity and inspects org_type to determine classification",
          "If Organization org_type = EMAIL_PROVIDER → auto-select PERSONAL (e.g., gmail.com, outlook.com)",
          "If Organization org_type = EMPLOYER or EDUCATIONAL → auto-select WORK (e.g., @acme.com, @stanford.edu)",
          "If Organization org_type = GOVERNMENT → auto-select WORK and flag for additional review",
          "If domain is unrecognized (no Organization match), no radio button is pre-selected — member must choose manually",
          "Organization must have a unique name globally — duplicate org names indicate a data issue",
          "Auto-detection is a convenience only — label reads 'Detected as [type]' to explain the selection",
          "Domain classification list is maintained by the platform team and updated periodically",
          "Classification check performed client-side against a cached domain list to avoid latency"
        ],
        apis: [
          { name: "GET /v1/identifiers/resolve/{emailId}", type: "existing", desc: "Resolve email to Organization identifier" },
          { name: "GET /v1/organizations/{orgUuid}/domains", type: "existing", desc: "Match email domain to Organization domain and validate org_type = EMAIL_PROVIDER" },
          { name: "GET /v1/organizations?domain={emailDomain}", type: "existing", desc: "Resolve domain to Organization entity — use org_type to determine PERSONAL vs WORK" }
        ],
        tables: [
          { name: "graph.organizations", op: "READ", fields: "org_id, org_name, org_type, domain", reason: "Resolve domain to Organization and derive classification from org_type" },
          { name: "graph.email_domain_classifications", op: "READ", fields: "domain, classification (PERSONAL | WORK), updated_at", reason: "Fallback classification if Organization not found" }
        ],
        ddd: {
          aggregateRoots: ["Wallet — email classification set within wallet boundary before creation", "Person — authenticated member whose wallet is being modified", "Organization — org_type drives the auto-classification logic"],
          entities: ["Email — classification attribute being determined before creation"],
          valueObjects: ["EmailDomain — extracted domain for Organization lookup", "EmailClassification — enum: PERSONAL, WORK", "OrgType — EMAIL_PROVIDER → PERSONAL; EMPLOYER/EDUCATIONAL → WORK"]
        },
        erd: {
          before: [
            { entity: "Organization (Gmail)", color: "#6B7280", fields: [{ k: "org_id", v: "ORG-GMAIL" }, { k: "org_type", v: "EMAIL_PROVIDER" }, { k: "domain", v: "gmail.com" }] },
            { entity: "Email (in-flight)", color: "#F59E0B", fields: [{ k: "address", v: "new@gmail.com" }, { k: "classification", v: "—" }, { k: "org_id", v: "—" }] }
          ],
          after: [
            { entity: "Organization (Gmail)", color: "#6B7280", fields: [{ k: "org_id", v: "ORG-GMAIL" }, { k: "org_type", v: "EMAIL_PROVIDER" }, { k: "domain", v: "gmail.com" }] },
            { entity: "Email (in-flight)", color: "#F59E0B", fields: [{ k: "address", v: "new@gmail.com" }, { k: "classification", v: "PERSONAL", changed: true }, { k: "org_id", v: "ORG-GMAIL", changed: true }] }
          ],
          links: {
            before: ["Email (in-flight) --DOMAIN_LOOKUP--> Organization (Gmail)"],
            after: ["Email (in-flight) --PROVIDED_BY--> Organization (Gmail)"]
          }
        }
      },
      {
        id: 3,
        action: "Member reviews type, optionally sets as primary, and taps 'Add & Verify'",
        refScreen: "Screen: Confirm Email Configuration",
        refDesc: "Member sees the auto-selected type and can override it. Below the radio buttons, a checkbox: 'Make this my primary email for all ID.me communications.' Member taps 'Add & Verify.'",
        rules: [
          "Member can override the auto-detected classification — switching between PERSONAL and WORK is unrestricted before submission",
          "Only one email per wallet can be designated PRIMARY — wallet-level invariant enforced at all times",
          "A wallet must have at most one primary email address at any given time — swap deferred until after verification",
          "If 'Set as primary' is checked, the primary swap will NOT execute until successful OTP verification — deferred intent",
          "Tooltip: 'Your primary email is used for account notifications, security alerts, and account recovery.'",
          "Email is created with verification_status = UNVERIFIED — valid statuses: UNVERIFIED, PENDING, VERIFIED, REVOKED",
          "Email must reference its providing Organization via org_id — the org_id resolved in Step 1/2 is persisted",
          "A date_added timestamp is recorded — starts the 30-day verification window; unverified emails auto-purge after 30 days",
          "All emails are added only through the wallet boundary — POST request scoped to the wallet aggregate",
          "System immediately initiates the OTP possession check (Phase 2) — no intermediate screen",
          "If the network call fails, a retry option is shown — member does not re-enter the email"
        ],
        apis: [
          { name: "POST /v1/persons/{person_id}/wallets/{wallet_id}/emails", type: "new", desc: "Create email on wallet with status=UNVERIFIED, classification, org_id, and set_as_primary intent" }
        ],
        tables: [
          { name: "graph.emails", op: "INSERT", fields: "email_id, wallet_id, person_id, email_address, classification, org_id, status='UNVERIFIED', set_as_primary_intent, date_added", reason: "Link new email to wallet in unverified state with org association" },
          { name: "graph.wallet_to_emails", op: "INSERT", fields: "wallet_id, email_id, relationship_type='OWNS', created_at", reason: "Create wallet-to-email relationship edge" },
          { name: "graph.email_to_org", op: "INSERT", fields: "email_id, org_id, relationship_type='PROVIDED_BY', created_at", reason: "Create email-to-organization relationship edge" }
        ],
        ddd: {
          aggregateRoots: ["Wallet — owns email creation; enforces at most one primary email", "Person — identity owner; email addition scoped to their session", "Organization — referenced via org_id on the email entity"],
          entities: ["Email — created within Wallet boundary with UNVERIFIED status and org_id reference"],
          valueObjects: ["EmailClassification — PERSONAL or WORK", "PrimaryIntent — boolean; swap deferred until post-verification", "EmailStatus — UNVERIFIED on creation", "OrgReference — org_id linking email to Organization"]
        },
        erd: {
          before: [
            { entity: "Wallet", color: "#1E40AF", fields: [{ k: "wallet_id", v: "W-001" }, { k: "status", v: "ACTIVE" }, { k: "emails", v: "[EM-100]" }] },
            { entity: "Email (existing primary)", color: "#6B7280", fields: [{ k: "email_id", v: "EM-100" }, { k: "address", v: "old@work.com" }, { k: "is_primary", v: "true" }, { k: "status", v: "VERIFIED" }] },
            { entity: "Organization (Gmail)", color: "#6B7280", fields: [{ k: "org_id", v: "ORG-GMAIL" }, { k: "org_type", v: "EMAIL_PROVIDER" }] }
          ],
          after: [
            { entity: "Wallet", color: "#1E40AF", fields: [{ k: "wallet_id", v: "W-001" }, { k: "status", v: "ACTIVE" }, { k: "emails", v: "[EM-100, EM-201]", changed: true }] },
            { entity: "Email (existing primary)", color: "#6B7280", fields: [{ k: "email_id", v: "EM-100" }, { k: "address", v: "old@work.com" }, { k: "is_primary", v: "true" }, { k: "status", v: "VERIFIED" }] },
            { entity: "Email (new)", color: "#059669", isNew: true, fields: [{ k: "email_id", v: "EM-201", changed: true }, { k: "address", v: "new@gmail.com", changed: true }, { k: "classification", v: "PERSONAL", changed: true }, { k: "org_id", v: "ORG-GMAIL", changed: true }, { k: "is_primary", v: "false", changed: true }, { k: "status", v: "UNVERIFIED", changed: true }, { k: "primary_intent", v: "true", changed: true }] },
            { entity: "Organization (Gmail)", color: "#6B7280", fields: [{ k: "org_id", v: "ORG-GMAIL" }, { k: "org_type", v: "EMAIL_PROVIDER" }] }
          ],
          links: {
            before: ["Wallet --HAS_EMAIL--> Email (existing)"],
            after: ["Wallet --HAS_EMAIL--> Email (existing)", "Wallet --HAS_EMAIL--> Email (new)", "Email (new) --PROVIDED_BY--> Organization (Gmail)"]
          }
        }
      }
    ]
  },
  {
    name: "Phase 2 — Possession Verification (OTP)",
    color: "#7C3AED",
    refScreen: "Screens: OTP Sent Confirmation → Enter OTP → Validation Result",
    steps: [
      {
        id: 4,
        action: "System generates and sends a 6-digit OTP to the newly added email address",
        refScreen: "Screen: OTP Sent — Check Your Inbox",
        refDesc: "Member sees: 'We sent a 6-digit code to j***n@gmail.com. Check your inbox and enter the code below.' A 10-minute countdown timer is displayed.",
        rules: [
          "OTP is a 6-digit numeric code generated using a cryptographically secure random number generator",
          "OTP is hashed (SHA-256 + salt) before storage — raw code is never persisted in the database",
          "OTP has a 10-minute time-to-live (TTL) — after expiry, the code is invalidated",
          "Email verification_status transitions from UNVERIFIED to PENDING once OTP is sent",
          "The OTP email is sent to the full (unmasked) address; UI displays a masked version for privacy",
          "Email delivery is logged with timestamp and status (SENT, DELIVERED, BOUNCED, FAILED)",
          "OTP email subject: 'Your ID.me verification code' — standard, recognizable",
          "OTP email body: 6-digit code in large font, expiry notice, confirmation member requested this",
          "Member is reminded to check spam/junk folders",
          "Only wallets in ACTIVE status can proceed — wallet status re-validated before OTP generation"
        ],
        apis: [
          { name: "POST /v1/verifications/emails", type: "existing", desc: "Perform possession check of email through email verification service" }
        ],
        tables: [
          { name: "graph.email_otps", op: "INSERT", fields: "otp_id, email_id, person_id, otp_hash, salt, expires_at, attempt_count=0, resend_count=1, status='SENT', created_at", reason: "Store hashed OTP with TTL" },
          { name: "graph.emails", op: "UPDATE", fields: "email_id, status='PENDING'", reason: "Transition email from UNVERIFIED to PENDING" },
          { name: "graph.email_delivery_log", op: "INSERT", fields: "log_id, otp_id, email_address, delivery_status='SENT', provider_message_id, sent_at", reason: "Track email delivery" }
        ],
        ddd: {
          aggregateRoots: ["Wallet — OTP flow is part of Email lifecycle within Wallet boundary", "Person — OTP generated for and scoped to the authenticated person"],
          entities: ["Email — transitions from UNVERIFIED to PENDING", "OTPRecord — new entity tracking code lifecycle"],
          valueObjects: ["OTP — hash, salt, expiry", "DeliveryStatus — SENT, DELIVERED, BOUNCED, FAILED", "TTL — 10-minute window", "EmailStatus — UNVERIFIED → PENDING"]
        },
        erd: {
          before: [
            { entity: "Wallet", color: "#1E40AF", fields: [{ k: "wallet_id", v: "W-001" }] },
            { entity: "Email (new)", color: "#F59E0B", fields: [{ k: "email_id", v: "EM-201" }, { k: "address", v: "new@gmail.com" }, { k: "status", v: "UNVERIFIED" }, { k: "org_id", v: "ORG-GMAIL" }] },
            { entity: "Organization (Gmail)", color: "#6B7280", fields: [{ k: "org_id", v: "ORG-GMAIL" }] }
          ],
          after: [
            { entity: "Wallet", color: "#1E40AF", fields: [{ k: "wallet_id", v: "W-001" }] },
            { entity: "Email (new)", color: "#F59E0B", fields: [{ k: "email_id", v: "EM-201" }, { k: "address", v: "new@gmail.com" }, { k: "status", v: "PENDING", changed: true }, { k: "org_id", v: "ORG-GMAIL" }] },
            { entity: "Organization (Gmail)", color: "#6B7280", fields: [{ k: "org_id", v: "ORG-GMAIL" }] },
            { entity: "OTP Record", color: "#059669", isNew: true, fields: [{ k: "otp_id", v: "OTP-501", changed: true }, { k: "otp_hash", v: "sha256(***)", changed: true }, { k: "expires_at", v: "+10 min", changed: true }, { k: "attempt_count", v: "0", changed: true }, { k: "status", v: "SENT", changed: true }] },
            { entity: "Delivery Log", color: "#059669", isNew: true, fields: [{ k: "delivery_status", v: "SENT", changed: true }, { k: "sent_at", v: "2026-02-07T...", changed: true }] }
          ],
          links: {
            before: ["Wallet --HAS_EMAIL--> Email (new)", "Email (new) --PROVIDED_BY--> Organization (Gmail)"],
            after: ["Wallet --HAS_EMAIL--> Email (new)", "Email (new) --PROVIDED_BY--> Organization (Gmail)", "Email (new) --HAS_OTP--> OTP Record", "OTP Record --LOGGED_IN--> Delivery Log"]
          }
        }
      },
      {
        id: 5,
        action: "Member retrieves OTP from inbox and enters it on the verification screen",
        refScreen: "Screen: Enter Verification Code",
        refDesc: "Member sees a 6-digit input field (auto-focused, accepts paste). Countdown timer shows remaining time. They enter the code and tap 'Verify.'",
        rules: [
          "Input field is auto-focused and accepts paste — members commonly copy-paste from email client",
          "Countdown timer shows remaining TTL — turns amber when under 2 minutes",
          "Entered OTP is hashed with stored salt and compared to stored hash — exact match required",
          "OTP must not be expired at time of entry — if 10-minute window passed: 'Your code has expired.'",
          "Maximum 5 incorrect entry attempts per OTP — after 5 failures, OTP invalidated; must resend",
          "Member can tap 'Resend Code' — up to 3 resends within rolling 24-hour window",
          "Each resend invalidates all previously issued OTPs and generates fresh code with new 10-min TTL",
          "After 3 resends exhausted, resend link disabled: 'Maximum resend attempts reached.'",
          "Email remains in PENDING status throughout OTP entry — does not revert on failed attempts",
          "All email modifications happen only through the wallet boundary"
        ],
        apis: [
          { name: "POST /persons/{person_id}/wallets/{wallet_id}/emails/{email_id}/verifications/validate-otp", type: "new", desc: "Validate OTP against stored hash — returns success or failure with remaining attempts" },
          { name: "POST /persons/{person_id}/wallets/{wallet_id}/emails/{email_id}/verifications/resend-otp", type: "new", desc: "Invalidate existing OTP and generate + send new one (max 3 resends per 24h)" }
        ],
        tables: [
          { name: "graph.email_otps", op: "UPDATE", fields: "otp_id, attempt_count, status='VERIFIED'|'EXPIRED'|'EXHAUSTED', verified_at", reason: "Update OTP record on verification" },
          { name: "graph.email_otps", op: "INSERT", fields: "otp_id (new), email_id, otp_hash, salt, expires_at, resend_count (incremented)", reason: "New OTP record on resend" }
        ],
        ddd: {
          aggregateRoots: ["Wallet — verification scoped within wallet's email management boundary", "Person — possession proof attributed to the authenticated person"],
          entities: ["Email — in PENDING status awaiting OTP confirmation", "OTPRecord — consumed on successful validation"],
          valueObjects: ["OTP — validated and consumed", "AttemptCount — max 5", "ResendCount — max 3 per 24h"]
        },
        erd: {
          before: [
            { entity: "Email (new)", color: "#F59E0B", fields: [{ k: "email_id", v: "EM-201" }, { k: "status", v: "PENDING" }] },
            { entity: "OTP Record", color: "#F59E0B", fields: [{ k: "otp_id", v: "OTP-501" }, { k: "status", v: "SENT" }, { k: "attempt_count", v: "0" }, { k: "expires_at", v: "+10 min" }] }
          ],
          after: [
            { entity: "Email (new)", color: "#F59E0B", fields: [{ k: "email_id", v: "EM-201" }, { k: "status", v: "PENDING" }] },
            { entity: "OTP Record", color: "#059669", fields: [{ k: "otp_id", v: "OTP-501" }, { k: "status", v: "VERIFIED", changed: true }, { k: "attempt_count", v: "1", changed: true }, { k: "verified_at", v: "2026-02-07T...", changed: true }] }
          ],
          links: {
            before: ["Email (new) --HAS_OTP--> OTP Record"],
            after: ["Email (new) --HAS_OTP--> OTP Record"]
          }
        }
      }
    ]
  },
  {
    name: "Phase 3 — Verification Success & Post-Processing",
    color: "#059669",
    refScreen: "Screens: Email Verified → Primary Swap → Success Confirmation → Updated Wallet",
    steps: [
      {
        id: 6,
        action: "OTP validated — email immediately marked Verified across all systems",
        refScreen: "Screen: Email Verified (transition screen)",
        refDesc: "Member sees a green checkmark: 'Your email has been verified!' Brief pause before proceeding to primary swap or final confirmation.",
        rules: [
          "Email verification_status transitions from PENDING to VERIFIED",
          "When verification_status transitions to VERIFIED, both verified_by and verified_at must be populated",
          "verified_by = 'OTP_POSSESSION_CHECK', verified_at = now()",
          "Verification is synchronous across all systems — no eventual consistency",
          "Graph Platform: email node and wallet-to-email edge updated to VERIFIED",
          "Wallet UI: email appears with ✅ badge in real time — no page refresh",
          "SuperApp: new email reflected immediately via event propagation",
          "OTP record marked as consumed — cannot be reused even if TTL not expired",
          "If synchronous write fails, transaction rolls back — partial verified state not acceptable",
          "Email org_id reference preserved through verification"
        ],
        apis: [
          { name: "PUT /v1/persons/{person_id}/wallets/{wallet_id}/emails", type: "new", desc: "Transition email to VERIFIED — populate verified_by and verified_at; sync write" }
        ],
        tables: [
          { name: "graph.emails", op: "UPDATE", fields: "email_id, status='VERIFIED', verified_by='OTP_POSSESSION_CHECK', verified_at=now()", reason: "Email node updated to verified" },
          { name: "graph.wallet_to_emails", op: "UPDATE", fields: "wallet_id, email_id, verification_status='VERIFIED', verified_at", reason: "Edge updated with verification status" },
          { name: "graph.email_otps", op: "UPDATE", fields: "otp_id, status='CONSUMED', consumed_at=now()", reason: "Mark OTP consumed" }
        ],
        ddd: {
          aggregateRoots: ["Wallet — email verification is state transition within wallet boundary", "Person — verification linked to person's identity assurance"],
          entities: ["Email — PENDING → VERIFIED; verified_by and verified_at populated", "OTPRecord — transitions to CONSUMED"],
          valueObjects: ["EmailStatus — PENDING → VERIFIED", "VerifiedBy — OTP_POSSESSION_CHECK", "VerificationTimestamp — exact moment"]
        },
        erd: {
          before: [
            { entity: "Wallet", color: "#1E40AF", fields: [{ k: "wallet_id", v: "W-001" }] },
            { entity: "Email (new)", color: "#F59E0B", fields: [{ k: "email_id", v: "EM-201" }, { k: "status", v: "PENDING" }, { k: "verified_by", v: "—" }, { k: "verified_at", v: "—" }] },
            { entity: "OTP Record", color: "#F59E0B", fields: [{ k: "otp_id", v: "OTP-501" }, { k: "status", v: "VERIFIED" }] },
            { entity: "Wallet → Email Edge", color: "#6B7280", fields: [{ k: "verification_status", v: "PENDING" }] }
          ],
          after: [
            { entity: "Wallet", color: "#1E40AF", fields: [{ k: "wallet_id", v: "W-001" }] },
            { entity: "Email (new)", color: "#059669", fields: [{ k: "email_id", v: "EM-201" }, { k: "status", v: "VERIFIED", changed: true }, { k: "verified_by", v: "OTP_POSSESSION_CHECK", changed: true }, { k: "verified_at", v: "2026-02-07T...", changed: true }] },
            { entity: "OTP Record", color: "#6B7280", fields: [{ k: "otp_id", v: "OTP-501" }, { k: "status", v: "CONSUMED", changed: true }] },
            { entity: "Wallet → Email Edge", color: "#059669", fields: [{ k: "verification_status", v: "VERIFIED", changed: true }] }
          ],
          links: {
            before: ["Wallet --HAS_EMAIL--> Email (new)", "Wallet → Email Edge --DESCRIBES--> Wallet ↔ Email", "Email (new) --HAS_OTP--> OTP Record"],
            after: ["Wallet --HAS_EMAIL--> Email (new)", "Wallet → Email Edge --DESCRIBES--> Wallet ↔ Email", "Email (new) --HAS_OTP--> OTP Record"]
          }
        }
      },
      {
        id: 7,
        action: "Primary email swap — new email promoted, previous primary demoted",
        refScreen: "Screen: Primary Email Updated (inline transition)",
        refDesc: "System executes the swap. 'Your primary email is now [new address].'",
        rules: [
          "A wallet must have at most one primary email at any given time — wallet-level invariant enforced atomically",
          "Primary swap executes ONLY if member checked 'Set as primary' AND email is now VERIFIED",
          "Only one email per wallet can be PRIMARY — swap is atomic: promote + demote in single transaction",
          "Newly verified email promoted to PRIMARY and becomes wallet identifier",
          "Previously primary email demoted to secondary — remains VERIFIED, usable for login",
          "Confirmation email sent to BOTH old and new primary addresses",
          "Primary swap propagated to all dependent systems: notifications, recovery, relying-party",
          "If propagation fails, transaction rolls back — inconsistent primary state not acceptable",
          "If member did NOT select 'Set as primary,' this step is skipped entirely",
          "All email modifications through wallet boundary only",
          "Email org_id reference preserved through primary swap"
        ],
        apis: [
          { name: "PATCH /v1/persons/{person_id}/wallets/{wallet_id}/emails/{email_id}", type: "new", desc: "Atomic swap: promote new to PRIMARY, demote old — enforces one-primary invariant" },
          { name: "POST /v1/persons/{person_id}/notifications/email-primary-change", type: "new", desc: "Send confirmation email to both old and new primary" }
        ],
        tables: [
          { name: "graph.emails", op: "UPDATE", fields: "email_id (new EM-201), is_primary=true, is_wallet_identifier=true, promoted_at=now()", reason: "Promote new email to primary" },
          { name: "graph.emails", op: "UPDATE", fields: "email_id (old EM-100), is_primary=false, is_wallet_identifier=false, demoted_at=now()", reason: "Demote old primary to secondary" },
          { name: "graph.notifications_log", op: "INSERT", fields: "notification_id, type='PRIMARY_EMAIL_CHANGE', old_email, new_email, sent_at", reason: "Log notification delivery" }
        ],
        ddd: {
          aggregateRoots: ["Wallet — enforces exactly one primary email at all times", "Person — primary change affects communication and recovery identity"],
          entities: ["Email (new) — promoted to PRIMARY and wallet identifier", "Email (old) — demoted to secondary, stays VERIFIED"],
          valueObjects: ["PrimaryFlag — only one true per wallet", "WalletIdentifier — canonical wallet email", "NotificationType — PRIMARY_EMAIL_CHANGE"]
        },
        erd: {
          before: [
            { entity: "Wallet", color: "#1E40AF", fields: [{ k: "wallet_id", v: "W-001" }] },
            { entity: "Email (old)", color: "#6B7280", fields: [{ k: "email_id", v: "EM-100" }, { k: "address", v: "old@work.com" }, { k: "is_primary", v: "true" }, { k: "is_wallet_id", v: "true" }, { k: "status", v: "VERIFIED" }] },
            { entity: "Email (new)", color: "#059669", fields: [{ k: "email_id", v: "EM-201" }, { k: "address", v: "new@gmail.com" }, { k: "is_primary", v: "false" }, { k: "is_wallet_id", v: "false" }, { k: "status", v: "VERIFIED" }] }
          ],
          after: [
            { entity: "Wallet", color: "#1E40AF", fields: [{ k: "wallet_id", v: "W-001" }] },
            { entity: "Email (old — demoted)", color: "#F59E0B", fields: [{ k: "email_id", v: "EM-100" }, { k: "address", v: "old@work.com" }, { k: "is_primary", v: "false", changed: true }, { k: "is_wallet_id", v: "false", changed: true }, { k: "status", v: "VERIFIED" }, { k: "demoted_at", v: "2026-02-07T...", changed: true }] },
            { entity: "Email (new ★ promoted)", color: "#059669", fields: [{ k: "email_id", v: "EM-201" }, { k: "address", v: "new@gmail.com" }, { k: "is_primary", v: "true", changed: true }, { k: "is_wallet_id", v: "true", changed: true }, { k: "status", v: "VERIFIED" }, { k: "promoted_at", v: "2026-02-07T...", changed: true }] },
            { entity: "Notification Log", color: "#059669", isNew: true, fields: [{ k: "type", v: "PRIMARY_EMAIL_CHANGE", changed: true }, { k: "sent_to_old", v: "true", changed: true }, { k: "sent_to_new", v: "true", changed: true }] }
          ],
          links: {
            before: ["Wallet --HAS_EMAIL(primary)--> Email (old)", "Wallet --HAS_EMAIL--> Email (new)"],
            after: ["Wallet --HAS_EMAIL--> Email (old — demoted)", "Wallet --HAS_EMAIL(primary)--> Email (new ★)", "Email (new ★) --NOTIFIED_VIA--> Notification Log", "Email (old) --NOTIFIED_VIA--> Notification Log"]
          }
        }
      },
      {
        id: 8,
        action: "Success confirmation — member returned to updated Wallet view",
        refScreen: "Screen: Success Confirmation → Wallet Email List",
        refDesc: "Member sees: 'Your email has been verified and set as your primary email.' 'Done' returns to updated wallet view.",
        rules: [
          "Success message is contextual: if primary set → 'verified and set as primary'; else → 'verified and added'",
          "Wallet Email Addresses view refreshes with updated primary designation and verified badges",
          "All emails display: primary (★), classification (PERSONAL / WORK), status (✅), Organization name",
          "At most one email has PRIMARY designation — wallet invariant visually reflected",
          "Each email shows its Organization association",
          "Audit record captures complete flow: added, org resolved, verified, promoted — with timestamps",
          "Member can immediately use new email for communications, recovery, and login",
          "If member navigates away before success screen, changes are persisted — screen is informational",
          "Email's global uniqueness now fully enforced — no other wallet can add this email without merge/relationship workflow"
        ],
        apis: [
          { name: "GET /persons/{person_id}/wallets/{wallet_id}/emails", type: "new", desc: "Refresh email list — classification, org_id, org_name, status, is_primary" },
          { name: "POST /persons/{person_id}/wallets/{wallet_id}/audit-log", type: "new", desc: "Record complete add-email flow audit entry" }
        ],
        tables: [
          { name: "graph.emails", op: "READ", fields: "email_id, email_address, classification, org_id, status, is_primary, verified_by, verified_at", reason: "Fetch updated email list with org associations" },
          { name: "graph.organizations", op: "READ", fields: "org_id, org_name, org_type", reason: "Resolve org_id to display Organization name" },
          { name: "graph.wallet_audit_log", op: "INSERT", fields: "audit_id, wallet_id, person_id, action='EMAIL_ADDED_AND_VERIFIED', email_id, org_id, set_as_primary, date_added, verified_at, promoted_at, completed_at", reason: "Immutable audit trail" }
        ],
        ddd: {
          aggregateRoots: ["Wallet — final state: new email integrated with org and primary designation", "Person — audit trail scoped to person; flow recorded against their identity", "Organization — displayed alongside email for domain-to-org confirmation"],
          entities: ["Email — fully verified, org-linked, optionally primary", "AuditEntry — immutable flow record"],
          valueObjects: ["AuditAction — EMAIL_ADDED, EMAIL_VERIFIED, EMAIL_PROMOTED_PRIMARY", "FlowTimestamps — date_added, verified_at, promoted_at, completed_at"]
        },
        erd: {
          before: [
            { entity: "Wallet", color: "#1E40AF", fields: [{ k: "wallet_id", v: "W-001" }] },
            { entity: "Email (new ★)", color: "#059669", fields: [{ k: "email_id", v: "EM-201" }, { k: "is_primary", v: "true" }, { k: "status", v: "VERIFIED" }] },
            { entity: "Email (old)", color: "#6B7280", fields: [{ k: "email_id", v: "EM-100" }, { k: "is_primary", v: "false" }, { k: "status", v: "VERIFIED" }] }
          ],
          after: [
            { entity: "Wallet", color: "#1E40AF", fields: [{ k: "wallet_id", v: "W-001" }] },
            { entity: "Email (new ★)", color: "#059669", fields: [{ k: "email_id", v: "EM-201" }, { k: "is_primary", v: "true" }, { k: "status", v: "VERIFIED" }] },
            { entity: "Email (old)", color: "#6B7280", fields: [{ k: "email_id", v: "EM-100" }, { k: "is_primary", v: "false" }, { k: "status", v: "VERIFIED" }] },
            { entity: "Audit Log", color: "#059669", isNew: true, fields: [{ k: "action", v: "EMAIL_ADDED_AND_VERIFIED", changed: true }, { k: "date_added", v: "2026-02-07T...", changed: true }, { k: "verified_at", v: "2026-02-07T...", changed: true }, { k: "promoted_at", v: "2026-02-07T...", changed: true }, { k: "completed_at", v: "2026-02-07T...", changed: true }] }
          ],
          links: {
            before: ["Wallet --HAS_EMAIL(primary)--> Email (new ★)", "Wallet --HAS_EMAIL--> Email (old)"],
            after: ["Wallet --HAS_EMAIL(primary)--> Email (new ★)", "Wallet --HAS_EMAIL--> Email (old)", "Wallet --AUDIT--> Audit Log"]
          }
        }
      }
    ]
  }
];

const overallErd = {
  before: [
    { entity: "Person", color: "#3B82F6", fields: [{ k: "person_id", v: "P-001" }, { k: "session", v: "ACTIVE" }] },
    { entity: "Wallet", color: "#1E40AF", fields: [{ k: "wallet_id", v: "W-001" }, { k: "status", v: "ACTIVE" }, { k: "primary_owner", v: "P-001" }, { k: "emails", v: "[EM-100]" }] },
    { entity: "Email (old — sole email, primary)", color: "#6B7280", fields: [{ k: "email_id", v: "EM-100" }, { k: "address", v: "old@work.com" }, { k: "classification", v: "WORK" }, { k: "org_id", v: "ORG-ACME" }, { k: "is_primary", v: "true" }, { k: "is_wallet_identifier", v: "true" }, { k: "status", v: "VERIFIED" }, { k: "verified_by", v: "OTP_POSSESSION_CHECK" }, { k: "verified_at", v: "2025-11-01T..." }] },
    { entity: "Organization (Acme Corp)", color: "#6B7280", fields: [{ k: "org_id", v: "ORG-ACME" }, { k: "org_name", v: "Acme Corp" }, { k: "org_type", v: "EMPLOYER" }, { k: "domain", v: "work.com" }] },
    { entity: "Organization (Gmail)", color: "#6B7280", fields: [{ k: "org_id", v: "ORG-GMAIL" }, { k: "org_name", v: "Google LLC" }, { k: "org_type", v: "EMAIL_PROVIDER" }, { k: "domain", v: "gmail.com" }] }
  ],
  after: [
    { entity: "Person", color: "#3B82F6", fields: [{ k: "person_id", v: "P-001" }, { k: "session", v: "ACTIVE" }] },
    { entity: "Wallet", color: "#1E40AF", fields: [{ k: "wallet_id", v: "W-001" }, { k: "status", v: "ACTIVE" }, { k: "primary_owner", v: "P-001" }, { k: "emails", v: "[EM-100, EM-201]", changed: true }] },
    { entity: "Email (old — demoted secondary)", color: "#F59E0B", fields: [{ k: "email_id", v: "EM-100" }, { k: "address", v: "old@work.com" }, { k: "classification", v: "WORK" }, { k: "org_id", v: "ORG-ACME" }, { k: "is_primary", v: "false", changed: true }, { k: "is_wallet_identifier", v: "false", changed: true }, { k: "status", v: "VERIFIED" }, { k: "demoted_at", v: "2026-02-07T...", changed: true }] },
    { entity: "Email (new ★ primary)", color: "#059669", isNew: true, fields: [{ k: "email_id", v: "EM-201", changed: true }, { k: "address", v: "new@gmail.com", changed: true }, { k: "classification", v: "PERSONAL", changed: true }, { k: "org_id", v: "ORG-GMAIL", changed: true }, { k: "is_primary", v: "true", changed: true }, { k: "is_wallet_identifier", v: "true", changed: true }, { k: "status", v: "VERIFIED", changed: true }, { k: "verified_by", v: "OTP_POSSESSION_CHECK", changed: true }, { k: "verified_at", v: "2026-02-07T...", changed: true }, { k: "promoted_at", v: "2026-02-07T...", changed: true }] },
    { entity: "Organization (Acme Corp)", color: "#6B7280", fields: [{ k: "org_id", v: "ORG-ACME" }, { k: "org_name", v: "Acme Corp" }, { k: "org_type", v: "EMPLOYER" }] },
    { entity: "Organization (Gmail)", color: "#6B7280", fields: [{ k: "org_id", v: "ORG-GMAIL" }, { k: "org_name", v: "Google LLC" }, { k: "org_type", v: "EMAIL_PROVIDER" }] },
    { entity: "Wallet → Email Edge (new)", color: "#059669", isNew: true, fields: [{ k: "wallet_id", v: "W-001", changed: true }, { k: "email_id", v: "EM-201", changed: true }, { k: "rel_type", v: "OWNS", changed: true }, { k: "verification_status", v: "VERIFIED", changed: true }] },
    { entity: "Email → Org Edge (new)", color: "#059669", isNew: true, fields: [{ k: "email_id", v: "EM-201", changed: true }, { k: "org_id", v: "ORG-GMAIL", changed: true }, { k: "rel_type", v: "PROVIDED_BY", changed: true }] },
    { entity: "OTP Record (consumed)", color: "#6B7280", fields: [{ k: "otp_id", v: "OTP-501" }, { k: "status", v: "CONSUMED" }, { k: "verified_at", v: "2026-02-07T..." }] },
    { entity: "Audit Log", color: "#059669", isNew: true, fields: [{ k: "action", v: "EMAIL_ADDED_AND_VERIFIED", changed: true }, { k: "date_added", v: "2026-02-07T...", changed: true }, { k: "verified_at", v: "2026-02-07T...", changed: true }, { k: "promoted_at", v: "2026-02-07T...", changed: true }] },
    { entity: "Notification Log", color: "#059669", isNew: true, fields: [{ k: "type", v: "PRIMARY_EMAIL_CHANGE", changed: true }, { k: "sent_to", v: "old@work.com, new@gmail.com", changed: true }] }
  ],
  links: {
    before: ["Person --OWNS--> Wallet", "Wallet --HAS_EMAIL(primary)--> Email (old)", "Email (old) --PROVIDED_BY--> Organization (Acme)"],
    after: ["Person --OWNS--> Wallet", "Wallet --HAS_EMAIL--> Email (old — demoted)", "Wallet --HAS_EMAIL(primary)--> Email (new ★)", "Email (old) --PROVIDED_BY--> Organization (Acme)", "Email (new ★) --PROVIDED_BY--> Organization (Gmail)", "Wallet → Email Edge --DESCRIBES--> Wallet ↔ Email (new ★)", "Email → Org Edge --DESCRIBES--> Email (new ★) ↔ Org (Gmail)", "Email (new ★) --HAS_OTP--> OTP Record", "Wallet --AUDIT--> Audit Log", "Email (new ★) --NOTIFIED_VIA--> Notification Log"]
  }
};

const rulesSummary = [
  "Wallet must be ACTIVE for any email operation; Person must be primary owner",
  "Email is globally unique across ALL wallets — duplicates trigger merge or relationship workflow",
  "Email domain must resolve to an Organization with org_type = EMAIL_PROVIDER",
  "Email classification (PERSONAL / WORK) is auto-detected from Organization org_type and overridable by member",
  "Only one email per wallet can be PRIMARY — enforced atomically with promote/demote swap",
  "Primary swap is deferred intent — executes only after successful OTP verification",
  "Email lifecycle: UNVERIFIED → PENDING (OTP sent) → VERIFIED (OTP validated) — each transition has rules",
  "When email transitions to VERIFIED, verified_by and verified_at must be populated",
  "OTP is 6-digit, hashed before storage, 10-min TTL, max 5 attempts, max 3 resends per 24h",
  "All email add/modify/remove operations happen only through the wallet aggregate boundary",
  "Unverified emails are auto-purged after 30 days from date_added",
  "Every entity change is auditable — immutable audit log records all transitions with timestamps"
];

const rulesAll = [];
phases.forEach(p => p.steps.forEach(s => s.rules.forEach(r => { if (!rulesAll.includes(r)) rulesAll.push(r); })));

const Badge = ({ text, color }) => (
  <span style={{ display: "inline-block", padding: "2px 8px", borderRadius: "4px", fontSize: "11px", fontWeight: 600, backgroundColor: color, color: "#fff", marginRight: "6px", whiteSpace: "nowrap" }}>{text}</span>
);
const OpBadge = ({ op }) => {
  const c = { READ: "#6B7280", INSERT: "#059669", UPDATE: "#D97706" };
  return <Badge text={op} color={c[op] || "#6B7280"} />;
};
const TypeBadge = ({ type }) => {
  const c = { existing: "#3B82F6", new: "#DC2626" };
  return <Badge text={type.toUpperCase()} color={c[type]} />;
};
const DDDBadge = ({ type }) => {
  const c = { "Aggregate Root": "#16A34A", Entity: "#CA8A04", "Value Object": "#DC2626" };
  return <Badge text={type} color={c[type]} />;
};

const ErdBox = ({ entity, color, fields, isNew }) => (
  <div style={{ border: `2px solid ${color}`, borderRadius: "6px", marginBottom: "8px", overflow: "hidden", backgroundColor: isNew ? "#F0FDF4" : "#fff" }}>
    <div style={{ backgroundColor: color, color: "#fff", padding: "4px 8px", fontSize: "11px", fontWeight: 700, display: "flex", alignItems: "center", gap: "6px" }}>
      {isNew && <span style={{ backgroundColor: "#fff", color, padding: "0 4px", borderRadius: "3px", fontSize: "9px", fontWeight: 800 }}>NEW</span>}
      {entity}
    </div>
    {fields.map((f, i) => (
      <div key={i} style={{ display: "flex", borderBottom: i < fields.length - 1 ? "1px solid #E5E7EB" : "none", fontSize: "10px" }}>
        <div style={{ padding: "3px 6px", fontWeight: 600, color: "#374151", width: "45%", backgroundColor: f.changed ? "#FEF9C3" : "transparent", borderRight: "1px solid #E5E7EB" }}>{f.k}</div>
        <div style={{ padding: "3px 6px", color: f.changed ? "#B45309" : "#6B7280", fontWeight: f.changed ? 600 : 400, width: "55%", backgroundColor: f.changed ? "#FEF9C3" : "transparent" }}>{f.v}</div>
      </div>
    ))}
  </div>
);

const LinkLine = ({ text, isNew }) => (
  <div style={{ fontSize: "10px", fontFamily: "monospace", color: isNew ? "#059669" : "#6B7280", padding: "2px 0", display: "flex", alignItems: "center", gap: "4px" }}>
    {isNew && <span style={{ backgroundColor: "#D1FAE5", color: "#059669", padding: "0 3px", borderRadius: "2px", fontSize: "8px", fontWeight: 700 }}>+</span>}
    <span>{text}</span>
  </div>
);

const ErdPanel = ({ before, after, links, title }) => {
  const bSet = new Set(links?.before || []);
  const aSet = new Set(links?.after || []);
  const newLinks = [...aSet].filter(l => !bSet.has(l));
  return (
    <div style={{ marginBottom: "14px" }}>
      <h3 style={{ fontSize: "12px", fontWeight: 700, color: "#111", marginBottom: "8px", textTransform: "uppercase", letterSpacing: "0.5px" }}>🗂️ {title || "Entity State — Before & After"}</h3>
      <div style={{ display: "flex", gap: "12px" }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: "11px", fontWeight: 700, color: "#6B7280", marginBottom: "6px", textTransform: "uppercase", textAlign: "center", padding: "4px", backgroundColor: "#F3F4F6", borderRadius: "4px" }}>⬅ Before</div>
          {before.map((e, i) => <ErdBox key={i} {...e} />)}
          {links?.before?.length > 0 && (
            <div style={{ border: "1px dashed #D1D5DB", borderRadius: "4px", padding: "6px 8px", marginTop: "6px", backgroundColor: "#F9FAFB" }}>
              <div style={{ fontSize: "9px", fontWeight: 700, color: "#9CA3AF", marginBottom: "4px", textTransform: "uppercase" }}>Relationships</div>
              {links.before.map((l, i) => <LinkLine key={i} text={l} />)}
            </div>
          )}
        </div>
        <div style={{ display: "flex", alignItems: "center", fontSize: "20px", color: "#D1D5DB", paddingTop: "24px" }}>→</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: "11px", fontWeight: 700, color: "#059669", marginBottom: "6px", textTransform: "uppercase", textAlign: "center", padding: "4px", backgroundColor: "#F0FDF4", borderRadius: "4px" }}>After ➡</div>
          {after.map((e, i) => <ErdBox key={i} {...e} />)}
          {links?.after?.length > 0 && (
            <div style={{ border: "1px dashed #BBF7D0", borderRadius: "4px", padding: "6px 8px", marginTop: "6px", backgroundColor: "#F0FDF4" }}>
              <div style={{ fontSize: "9px", fontWeight: 700, color: "#059669", marginBottom: "4px", textTransform: "uppercase" }}>Relationships</div>
              {links.after.map((l, i) => <LinkLine key={i} text={l} isNew={newLinks.includes(l)} />)}
            </div>
          )}
        </div>
      </div>
      <div style={{ marginTop: "6px", display: "flex", gap: "12px", fontSize: "10px", color: "#9CA3AF", flexWrap: "wrap" }}>
        <span>🟡 Yellow = changed value</span><span>🟢 NEW = entity created</span><span style={{ fontFamily: "monospace", color: "#059669" }}>+ = new relationship</span>
      </div>
    </div>
  );
};

export default function App() {
  const [sel, setSel] = useState(null);
  const [view, setView] = useState("steps"); // steps | overall | rules
  const allSteps = phases.flatMap(p => p.steps);
  const step = view === "steps" && sel !== null ? allSteps.find(s => s.id === sel) : null;

  return (
    <div style={{ display: "flex", height: "100vh", fontFamily: "-apple-system, BlinkMacSystemFont, sans-serif", fontSize: "13px" }}>
      <div style={{ width: "42%", overflowY: "auto", borderRight: "2px solid #E5E7EB", padding: "16px", backgroundColor: "#FAFAFA" }}>
        <h2 style={{ fontSize: "15px", fontWeight: 700, marginBottom: "4px", color: "#111" }}>Add Email to Wallet — Happy Path</h2>
        <p style={{ fontSize: "11px", color: "#6B7280", marginBottom: "8px" }}>Member adds a new email, verifies via OTP, optionally sets as primary. Click any step →</p>
        <div style={{ display: "flex", gap: "8px", marginBottom: "16px", flexWrap: "wrap" }}>
          <DDDBadge type="Aggregate Root" /><DDDBadge type="Entity" /><DDDBadge type="Value Object" /><TypeBadge type="new" />
        </div>
        {phases.map((phase, pi) => (
          <div key={pi} style={{ marginBottom: "16px" }}>
            <div style={{ fontSize: "12px", fontWeight: 700, color: "#fff", backgroundColor: phase.color, padding: "6px 10px", borderRadius: "6px", marginBottom: "2px" }}>{phase.name}</div>
            <div style={{ fontSize: "10px", color: "#6B7280", padding: "2px 10px 6px", fontStyle: "italic" }}>{phase.refScreen}</div>
            {phase.steps.map(s => (
              <div key={s.id} onClick={() => { setSel(s.id); setView("steps"); }} style={{
                padding: "8px 10px", marginBottom: "4px", borderRadius: "6px", cursor: "pointer",
                border: sel === s.id && view === "steps" ? "2px solid #3B82F6" : "1px solid #E5E7EB",
                backgroundColor: sel === s.id && view === "steps" ? "#EFF6FF" : "#fff", transition: "all 0.15s"
              }}>
                <div style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
                  <span style={{ minWidth: "22px", height: "22px", borderRadius: "50%", backgroundColor: sel === s.id && view === "steps" ? "#3B82F6" : "#D1D5DB", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "11px", fontWeight: 700, flexShrink: 0 }}>{s.id}</span>
                  <span style={{ fontSize: "12px", color: "#374151", lineHeight: "1.4" }}>{s.action}</span>
                </div>
              </div>
            ))}
          </div>
        ))}
        <div onClick={() => { setView("overall"); setSel(null); }} style={{
          padding: "10px", borderRadius: "8px", cursor: "pointer", marginTop: "4px",
          border: view === "overall" ? "2px solid #7C3AED" : "2px dashed #7C3AED",
          backgroundColor: view === "overall" ? "#F5F3FF" : "#FAFAFA", textAlign: "center"
        }}>
          <span style={{ fontSize: "12px", fontWeight: 700, color: "#7C3AED" }}>🗺️ Overall ERD — Before & After Full Flow</span>
        </div>
        <div onClick={() => { setView("rules"); setSel(null); }} style={{
          padding: "10px", borderRadius: "8px", cursor: "pointer", marginTop: "8px",
          border: view === "rules" ? "2px solid #B45309" : "2px dashed #B45309",
          backgroundColor: view === "rules" ? "#FFFBEB" : "#FAFAFA", textAlign: "center"
        }}>
          <span style={{ fontSize: "12px", fontWeight: 700, color: "#B45309" }}>📋 All Business & Invariant Rules</span>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "16px", backgroundColor: "#fff" }}>
        {view === "rules" ? (
          <div>
            <div style={{ backgroundColor: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: "8px", padding: "12px", marginBottom: "16px" }}>
              <div style={{ fontSize: "14px", fontWeight: 700, color: "#92400E", marginBottom: "4px" }}>📋 Business & Invariant Rules — Complete Reference</div>
              <div style={{ fontSize: "11px", color: "#78350F" }}>All rules enforced across the Add Email happy path flow (Steps 1–8).</div>
            </div>
            <div style={{ marginBottom: "20px" }}>
              <h3 style={{ fontSize: "13px", fontWeight: 700, color: "#111", marginBottom: "10px", borderBottom: "2px solid #FDE68A", paddingBottom: "6px" }}>List 1 — Key Invariants (Summary)</h3>
              <div style={{ border: "1px solid #E5E7EB", borderRadius: "6px", padding: "12px", backgroundColor: "#FFF7ED" }}>
                {rulesSummary.map((r, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: "8px", marginBottom: "8px" }}>
                    <span style={{ minWidth: "22px", height: "22px", borderRadius: "50%", backgroundColor: "#B45309", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "10px", fontWeight: 700, flexShrink: 0 }}>{i + 1}</span>
                    <span style={{ fontSize: "12px", color: "#374151", lineHeight: "1.5", fontWeight: 600 }}>{r}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h3 style={{ fontSize: "13px", fontWeight: 700, color: "#111", marginBottom: "10px", borderBottom: "2px solid #FDE68A", paddingBottom: "6px" }}>List 2 — All Rules by Step (Complete)</h3>
              {phases.map((p, pi) => (
                <div key={pi} style={{ marginBottom: "16px" }}>
                  <div style={{ fontSize: "12px", fontWeight: 700, color: "#fff", backgroundColor: p.color, padding: "6px 10px", borderRadius: "6px", marginBottom: "8px" }}>{p.name}</div>
                  {p.steps.map(s => (
                    <div key={s.id} style={{ marginBottom: "12px", border: "1px solid #E5E7EB", borderRadius: "6px", overflow: "hidden" }}>
                      <div style={{ backgroundColor: "#F3F4F6", padding: "6px 10px", fontSize: "11px", fontWeight: 700, color: "#374151" }}>Step {s.id}: {s.action}</div>
                      <ul style={{ margin: 0, padding: "8px 10px 8px 28px", listStyleType: "disc" }}>
                        {s.rules.map((r, i) => (
                          <li key={i} style={{ fontSize: "11px", color: "#374151", marginBottom: "4px", lineHeight: "1.5" }}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        ) : view === "overall" ? (
          <div>
            <div style={{ backgroundColor: "#F5F3FF", border: "1px solid #DDD6FE", borderRadius: "8px", padding: "12px", marginBottom: "16px" }}>
              <div style={{ fontSize: "14px", fontWeight: 700, color: "#5B21B6", marginBottom: "4px" }}>🗺️ Overall Entity State — Full Happy Path</div>
              <div style={{ fontSize: "11px", color: "#6B21A8", lineHeight: "1.5" }}>Complete before/after of all entities across the Add Email flow (Steps 1–8).</div>
            </div>
            <ErdPanel before={overallErd.before} after={overallErd.after} links={overallErd.links} title="Complete Flow — Before & After" />
            <div style={{ backgroundColor: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: "8px", padding: "12px", marginTop: "12px" }}>
              <div style={{ fontSize: "11px", fontWeight: 700, color: "#92400E", marginBottom: "6px" }}>Summary of Changes</div>
              <ul style={{ margin: 0, paddingLeft: "16px", fontSize: "11px", color: "#78350F", lineHeight: "1.6" }}>
                <li><b>Email (EM-201)</b> — Created → verified (OTP) → promoted to primary; linked to ORG-GMAIL</li>
                <li><b>Email (EM-100)</b> — Demoted from primary to secondary; remains verified</li>
                <li><b>Wallet (W-001)</b> — Now two emails; primary changed EM-100 → EM-201</li>
                <li><b>Wallet → Email Edge</b> — New OWNS relationship for EM-201, verification_status=VERIFIED</li>
                <li><b>Email → Org Edge</b> — New PROVIDED_BY relationship EM-201 → ORG-GMAIL</li>
                <li><b>OTP Record</b> — Created → verified → consumed (immutable after consumption)</li>
                <li><b>Audit Log</b> — Complete flow with all transition timestamps</li>
                <li><b>Notification Log</b> — Primary change sent to both old and new</li>
                <li><b>Person, Organizations</b> — Unchanged (read-only throughout)</li>
              </ul>
            </div>
          </div>
        ) : !step ? (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: "#9CA3AF" }}>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: "36px", marginBottom: "8px" }}>←</div>
              <div style={{ fontSize: "14px" }}>Click a step to view details</div>
            </div>
          </div>
        ) : (
          <div>
            <div style={{ backgroundColor: "#FDF4FF", border: "1px solid #E9D5FF", borderRadius: "8px", padding: "12px", marginBottom: "12px" }}>
              <div style={{ fontSize: "11px", fontWeight: 700, color: "#7C3AED", marginBottom: "4px", textTransform: "uppercase", letterSpacing: "0.5px" }}>📱 Reference Screen</div>
              <div style={{ fontSize: "12px", fontWeight: 600, color: "#581C87", marginBottom: "4px" }}>{step.refScreen}</div>
              <div style={{ fontSize: "11px", color: "#6B21A8", lineHeight: "1.5" }}>{step.refDesc}</div>
            </div>
            <div style={{ backgroundColor: "#F0F9FF", border: "1px solid #BAE6FD", borderRadius: "8px", padding: "12px", marginBottom: "12px" }}>
              <div style={{ fontSize: "11px", fontWeight: 600, color: "#0369A1", marginBottom: "2px" }}>STEP {step.id} — MEMBER ACTION</div>
              <div style={{ fontSize: "13px", fontWeight: 600, color: "#0C4A6E" }}>{step.action}</div>
            </div>
            <div style={{ marginBottom: "14px" }}>
              <h3 style={{ fontSize: "12px", fontWeight: 700, color: "#111", marginBottom: "8px", textTransform: "uppercase", letterSpacing: "0.5px" }}>📋 Business & Invariant Rules</h3>
              <div style={{ border: "1px solid #E5E7EB", borderRadius: "6px", padding: "10px 10px 10px 12px", backgroundColor: "#FFFBEB" }}>
                <ul style={{ margin: 0, paddingLeft: "16px", listStyleType: "disc" }}>
                  {step.rules.map((r, i) => <li key={i} style={{ fontSize: "12px", color: "#374151", marginBottom: "6px", lineHeight: "1.5", paddingLeft: "4px" }}>{r}</li>)}
                </ul>
              </div>
            </div>
            <div style={{ marginBottom: "14px" }}>
              <h3 style={{ fontSize: "12px", fontWeight: 700, color: "#111", marginBottom: "8px", textTransform: "uppercase", letterSpacing: "0.5px" }}>🧩 Domain Model (DDD)</h3>
              <div style={{ border: "1px solid #E5E7EB", borderRadius: "6px", padding: "10px", backgroundColor: "#F0FDF4" }}>
                {step.ddd.aggregateRoots.map((a, i) => <div key={`ar-${i}`} style={{ marginBottom: "5px", display: "flex", alignItems: "flex-start", gap: "6px" }}><DDDBadge type="Aggregate Root" /><span style={{ fontSize: "11px", color: "#374151", lineHeight: "1.5" }}>{a}</span></div>)}
                {step.ddd.entities.map((e, i) => <div key={`en-${i}`} style={{ marginBottom: "5px", display: "flex", alignItems: "flex-start", gap: "6px" }}><DDDBadge type="Entity" /><span style={{ fontSize: "11px", color: "#374151", lineHeight: "1.5" }}>{e}</span></div>)}
                {step.ddd.valueObjects.map((v, i) => <div key={`vo-${i}`} style={{ marginBottom: i < step.ddd.valueObjects.length - 1 ? "5px" : 0, display: "flex", alignItems: "flex-start", gap: "6px" }}><DDDBadge type="Value Object" /><span style={{ fontSize: "11px", color: "#374151", lineHeight: "1.5" }}>{v}</span></div>)}
              </div>
            </div>
            <div style={{ marginBottom: "14px" }}>
              <h3 style={{ fontSize: "12px", fontWeight: 700, color: "#111", marginBottom: "8px", textTransform: "uppercase", letterSpacing: "0.5px" }}>🔌 APIs Invoked</h3>
              {step.apis.map((a, i) => (
                <div key={i} style={{ border: "1px solid #E5E7EB", borderRadius: "6px", padding: "8px 10px", marginBottom: "6px", backgroundColor: "#FAFAFA" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px", flexWrap: "wrap" }}>
                    <TypeBadge type={a.type} /><code style={{ fontSize: "11px", fontWeight: 600, color: "#1E293B", wordBreak: "break-all" }}>{a.name}</code>
                  </div>
                  <div style={{ fontSize: "11px", color: "#6B7280", paddingLeft: "2px" }}>{a.desc}</div>
                </div>
              ))}
            </div>
            <div style={{ marginBottom: "14px" }}>
              <h3 style={{ fontSize: "12px", fontWeight: 700, color: "#111", marginBottom: "8px", textTransform: "uppercase", letterSpacing: "0.5px" }}>🗄️ Data Model Changes</h3>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px" }}>
                <thead>
                  <tr style={{ backgroundColor: "#F3F4F6" }}>
                    <th style={{ textAlign: "left", padding: "6px 8px", borderBottom: "2px solid #D1D5DB", fontWeight: 700 }}>Table</th>
                    <th style={{ textAlign: "left", padding: "6px 8px", borderBottom: "2px solid #D1D5DB", fontWeight: 700, width: "60px" }}>Op</th>
                    <th style={{ textAlign: "left", padding: "6px 8px", borderBottom: "2px solid #D1D5DB", fontWeight: 700 }}>Fields</th>
                    <th style={{ textAlign: "left", padding: "6px 8px", borderBottom: "2px solid #D1D5DB", fontWeight: 700 }}>Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {step.tables.map((t, i) => (
                    <tr key={i} style={{ borderBottom: "1px solid #E5E7EB" }}>
                      <td style={{ padding: "6px 8px", fontWeight: 600, color: "#7C3AED" }}>{t.name}</td>
                      <td style={{ padding: "6px 8px" }}><OpBadge op={t.op} /></td>
                      <td style={{ padding: "6px 8px" }}><code style={{ fontSize: "10px", color: "#374151", wordBreak: "break-all" }}>{t.fields}</code></td>
                      <td style={{ padding: "6px 8px", color: "#6B7280" }}>{t.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{ marginTop: "10px", display: "flex", gap: "12px", fontSize: "10px", color: "#9CA3AF" }}>
                <span>🟣 <b>graph.*</b> = Graph Platform</span>
                <span style={{ marginLeft: "auto" }}>
                  <span style={{ backgroundColor: "#6B7280", color: "#fff", padding: "1px 5px", borderRadius: "3px", marginRight: "4px" }}>READ</span>
                  <span style={{ backgroundColor: "#059669", color: "#fff", padding: "1px 5px", borderRadius: "3px", marginRight: "4px" }}>INSERT</span>
                  <span style={{ backgroundColor: "#D97706", color: "#fff", padding: "1px 5px", borderRadius: "3px" }}>UPDATE</span>
                </span>
              </div>
            </div>
            <ErdPanel before={step.erd.before} after={step.erd.after} links={step.erd.links} />
          </div>
        )}
      </div>
    </div>
  );
}
