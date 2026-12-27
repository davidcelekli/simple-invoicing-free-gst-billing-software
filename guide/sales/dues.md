---
description: "See which customers owe you money and which supplier bills you still have to pay, chase overdue invoices with email reminders, and export either list."
---

# Invoice Dues

**Sales → Invoice Dues** shows who owes you money and helps you chase it. It also shows the supplier bills you still have to pay, under [Bills to pay](#bills-to-pay). Everyone can view it. Only admins and managers can send email reminders.

![The Dues page](/screens/dues.webp)

## What is listed

The page opens on **Customers owe you**: active sales invoices with money still owing. Cancelled invoices and fully paid invoices are not listed. Purchases are on the other tab, [Bills to pay](#bills-to-pay).

The remaining amount is the invoice total, less credit notes, less payments **allocated to that invoice**.

An invoice with no due date, such as a marketplace sale, counts as due on its invoice date. Each row shows the invoice in its own currency, even if you have since changed your company's currency.

::: warning Allocate your receipts
A receipt recorded without [allocating it to an invoice](./cash-bank#record-a-receipt-against-invoices) does not reduce the amount here, even though the customer has paid.
:::

If a party owes you and you also owe them on purchase invoices, the row notes the net position. If what you owe covers it fully, they are hidden.

## Choose what to see

The page opens on **All dues**. Also available are **Overdue**, which means due before today, **Next 7 days**, **Next 15 days**, **Custom days** and **Exact date**.

You can narrow by **Ledger**, search, and sort by amount, oldest due date or customer name. **Reset filters** clears everything.

The **Receivables ageing** strip groups the money into not yet due, 1 to 30, 31 to 60, 61 to 90 and over 90 days overdue. It follows your **Ledger** and search filters, but not the choice of period, so it always covers everything still owing.

## Chase a payment

Each row has these buttons:

- **Payment received**: records money received against this invoice. See [Money received for one bill](./cash-bank#money-received-for-one-bill).
- **WhatsApp**: opens a chat with a polite reminder ready to send. It appears when the ledger has a usable phone number.
- **Ledger**: opens the party's statement, where **Send Reminder** emails one party.
- **View**: previews the invoice.

## Remind everyone

**Send reminders to all** emails every ledger with unpaid invoices. Each email lists their unpaid invoices and total.

- It **ignores your filters**, so it covers everyone with a balance and not just the rows on screen.
- Ledgers with no email, or whose balance is covered by what you owe them, are skipped and reported to you.
- If an email can't be sent, the result names the ledger and gives the reason.
- On a self-hosted copy with no active email account, nothing is sent. [Set up email](../settings/email#on-a-self-hosted-copy) first.
- On the hosted version, these count toward your limit of 50 emails in 24 hours.

## Export

**Export CSV** downloads the current page: customer, invoice number, dates, total and amount due.

## Bills to pay

The **Bills to pay** tab lists your active purchase invoices with money still owing, with the same filters, search and sorting. Search also finds the number on the supplier's own bill. The **Payables ageing** strip shows how much is not yet due and how much is late, by days overdue.

- The amount to pay is the bill total, less the supplier's credit notes, less payments **allocated to that bill** and TDS you deducted on them. A payment you have not allocated does not reduce it, and neither does an opening balance.
- A bill with no due date counts as due on its invoice date.
- If the supplier also owes you, the row says how much, and who owes whom once all unpaid bills between you are counted. Opening balances and unallocated payments are not in that figure. The bill stays listed in full, because it still has a due date.
- To record a payment, click the supplier's name to open their ledger and [allocate the payment to the bill](./cash-bank#record-a-payment).
- There are no reminder buttons here. **Send reminders to all** only ever emails customers.
- **Export CSV** downloads the current page: supplier, both invoice numbers, dates, total and amount due.
