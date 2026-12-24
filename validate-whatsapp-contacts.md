---
name: validate-whatsapp-contacts
description: Clean, validate, normalize and deduplicate contacts before any WhatsApp send.
---

# n8n tool setup (Custom Code Tool)
- Node name: `validate_whatsapp_contacts` (underscores, so the agent can call it)
- Language: JavaScript. Code: `validate_whatsapp_contacts.js`
- Specify Input Schema: on, "Define using JSON Schema"

## Description (paste into the node)
Call this once, before any WhatsApp send, with the full contact list. Returns JSON with
validContacts, invalidContacts, skippedDuplicates and summary. Send only to validContacts.

## Input schema
```json
{
  "type": "object",
  "properties": {
    "contacts": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "name": { "type": "string" },
          "phone": { "type": "string" },
          "customVars": { "type": "object", "additionalProperties": { "type": "string" } }
        }
      }
    }
  },
  "required": ["contacts"]
}
```

## Agent system prompt rule
Never send to a number that is not in validContacts. Never edit or retype a returned phone number.
Include invalidContacts and skippedDuplicates in the run report.