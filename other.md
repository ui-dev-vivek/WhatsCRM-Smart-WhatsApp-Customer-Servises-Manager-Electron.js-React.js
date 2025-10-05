# WhatsApp CRM – Services & Invoice Module

## Overview

This module allows small business owners to manage their **services/products**, **generate invoices**, and **send them automatically via WhatsApp**.  
It is designed to be **flexible** so it works for multiple business types (PG owners, coaches, shops, freelancers, etc.).

Key Features:

- Service/Product management with **dynamic fields**.
- Template-based messaging with **placeholders**.
- Invoice generation and auto-send on WhatsApp.
- Extra charges and custom fields for each invoice.
- Payment tracking and basic accounting.
- Dashboard for invoices, payments, and revenue analytics.

---

## 1. Service / Product Management

Users can create **services/products** for their business.

### Fields:

| Field           | Type       | Description |
|-----------------|------------|-------------|
| `id`            | Integer    | Auto-increment unique ID |
| `name`          | String     | Service/Product name |
| `price`         | Float      | Default price |
| `unit`          | String     | Optional unit (piece, month, hour) |
| `category`      | String     | Optional grouping |
| `dynamic_fields`| JSON       | Array of custom field definitions (e.g., Color, Electricity, Room Type) |
| `description`   | Text       | Optional description |

**Example Dynamic Fields**:

```json
[
  {"name": "Color", "type": "text"},
  {"name": "Size", "type": "dropdown", "options": ["S","M","L"]},
  {"name": "Electricity Included", "type": "boolean"}
]
2. Template System
Templates can include placeholders to auto-fill invoice or service information.

Placeholder Examples:
{{customer_name}} → Customer’s name

{{service_name}} → Selected service/product

{{amount}} → Calculated amount

{{dynamic_fields}} → Values filled for dynamic fields

{{due_date}} → Payment due date

Example Template:

css
Copy code
Hello {{customer_name}},

Here is your invoice for {{service_name}}:

Amount: ₹{{amount}}
Details: {{dynamic_fields}}

Please pay before {{due_date}}.
3. Invoice Management
Invoices are created per customer, with the ability to select services/products and fill dynamic fields.

Fields:
Field	Type	Description
id	Integer	Auto-increment invoice ID
customer_id	Integer	Linked to customer
services	JSON	List of services/products + quantities + dynamic field values
subtotal	Float	Sum of services before extra charges
extra_charges	JSON	Optional additional charges (name + amount)
total	Float	Final amount after extra charges
status	Enum	Pending, Paid, Partial
due_date	Date	Optional due date
created_at	DateTime	Timestamp
sent_on_whatsapp	Boolean	Indicates if invoice has been sent automatically

4. Payment Tracking
Invoices should track payments:

Field	Type	Description
invoice_id	Integer	Linked invoice
payment_date	DateTime	Payment timestamp
amount	Float	Amount paid
method	Enum	Cash, UPI, Bank, etc.
status	Enum	Paid, Partial, Failed
notes	Text	Optional notes

5. Workflow
Step 1: Create Service/Product
User adds services/products.

Defines dynamic fields if needed.

Step 2: Create Invoice
Select customer.

Pick services/products from catalog.

Fill dynamic field values.

Add any extra charges if required.

Step 3: Generate Message
Fill template placeholders with invoice data.

Optionally generate PDF invoice.

Step 4: Auto-send WhatsApp
System sends invoice text and optional PDF via whatsapp-web.js.

Mark invoice as sent_on_whatsapp = true.

Step 5: Payment Tracking
Update invoice status manually or automatically when payment is received.

Optionally send reminder messages for pending invoices.

6. Dynamic Fields Example
PG Owner Scenario:

Customer	Room Type	Electricity	Rent
Rahul	Premium	Yes	8000
Aman	Smart	No	7000

Dynamic fields: Room Type, Electricity

Message template dynamically fills these fields per customer.

Cloth Shop Scenario:

Product: “Kurti”

Dynamic fields: Color, Size

Template:

css
Copy code
Hi {{customer_name}}, your order:
{{service_name}} – ₹{{amount}}
Color: {{Color}}, Size: {{Size}}
7. Database Schema (SQLite)
Tables
services

Column	Type	Notes
id	INTEGER	PRIMARY KEY
name	TEXT	Required
price	REAL	Required
unit	TEXT	Optional
category	TEXT	Optional
dynamic_fields	TEXT	JSON string
description	TEXT	Optional

invoices

Column	Type	Notes
id	INTEGER	PRIMARY KEY
customer_id	INTEGER	FOREIGN KEY
services	TEXT	JSON string of services + dynamic field values
subtotal	REAL	
extra_charges	TEXT	JSON string
total	REAL	
status	TEXT	Pending, Paid, Partial
due_date	TEXT	ISO date string
created_at	TEXT	ISO datetime
sent_on_whatsapp	INTEGER	0/1 Boolean

payments

Column	Type	Notes
id	INTEGER	PRIMARY KEY
invoice_id	INTEGER	FOREIGN KEY
payment_date	TEXT	ISO datetime
amount	REAL	Paid amount
method	TEXT	Cash/UPI/Bank
status	TEXT	Paid, Partial, Failed
notes	TEXT	Optional

8. Key Design Notes
System must allow dynamic fields per service/product and invoice.

Auto-send WhatsApp messages when invoice is created.

Flexible enough to handle any small business scenario.

Payment tracking and reminders integrated.

Template system separates message format from service data.

End of Module Specification

yaml
Copy code

---

This **Markdown file** gives AI or developers:  

- Full **overview and idea**  
- **Workflow steps**  
- **Dynamic field logic**  
- **Example scenarios**  
- **Database schema**  

---

Vivek, if you want, I can also make a **visual diagram / workflow image** for this module that shows:  

`Services → Invoice → Dynamic Fields → Template → WhatsApp → Payment Tracking`.  