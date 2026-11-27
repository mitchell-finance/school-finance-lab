# Try the demos

[Open my school finance lab](https://mitchell-finance.github.io/school-finance-lab/). Choose a workflow and follow a fictional case from first review to sign-off.

| Worked example | Question |
| --- | --- |
| [Reconcile a school trip](https://mitchell-finance.github.io/school-finance-lab/trip-settlement/) | Families paid £4,800. Why did £4,524 reach the bank? |
| [Cover an absent budget holder](https://mitchell-finance.github.io/school-finance-lab/delegated-approval/) | Who can approve a revised science order while the budget holder is away? |

I’m Stephen Mitchell. I built both examples with fictional aggregate data. In the first, I can trace the deposits and fees to the clearing account. In the second, I can trace each decision to a role, request revision and policy. The simulated controls run in the browser. Refresh or reset starts that scenario again. No payment is sent, personal data collected by the demos, or live approval granted.

![Trip reconciliation](screens/trip.png)
![Delegation worklist](screens/approval.png)

## Two routes to try

- **School trip.** Start with £4,500. Request advice PA-41 and check the following day’s receipts. Both candidates are £24. Only one carries the trip reference. Match it, post both bank lines and sign off the clearing account.
- **Science purchase.** Approve the £1,800 request, then apply the revised £2,400 quote. Escalate revision 2, review it as the trust finance lead and issue the order. The £10,000 budget then has £7,600 available. Try £5,200 on a fresh run to see a quotation returned.

## Inspect the workings

[Transaction and delegation rules](model.mjs) · [Tests](test.mjs). Run `node --test test.mjs`. Serve this folder with `python -m http.server` and open the printed local address. Each journal uses integer pence and one debit and credit of equal value. The fictional trip collections are deposits pending the event. The cover limit is per request. The simulated handovers and decision history illustrate policy; production identity, authorisation and retention would need separate implementation.
