# Try the demos

[Open my school finance lab](https://mitchell-finance.github.io/school-finance-lab/). Choose a question and make a decision in your browser.

| Worked example | Question |
| --- | --- |
| [Reconcile a school trip](https://mitchell-finance.github.io/school-finance-lab/trip-settlement/) | Families paid £4,800. Why did £4,524 reach the bank? |
| [Cover an absent budget holder](https://mitchell-finance.github.io/school-finance-lab/delegated-approval/) | Who can approve a revised science order while the budget holder is away? |

I’m Stephen Mitchell. I built both examples with fictional aggregate data. In the first, I can trace the deposits and fees to the clearing account. In the second, I can trace each decision to a role, request revision and policy. The simulated controls run in the browser. Refresh or reset starts that scenario again. No payment is sent, personal data collected by the demos, or live approval granted.

![Trip reconciliation](screens/trip.png)
![Delegation worklist](screens/approval.png)

## An illustrative design exercise

I would ask a school office colleague what they check first when a provider pays less than expected. I would ask the finance officer what evidence lets them clear the difference. Their answers would determine whether I open on the batch breakdown or the unresolved bank line. For acceptance, I’d give both colleagues the £4,500 line: they should identify £24 outstanding, find the evidence request and confirm that no settlement journal was created.

## Inspect the workings

[Transaction and delegation rules](model.mjs) · [Tests](test.mjs). Run `node --test test.mjs`. Serve this folder with `python -m http.server` and open the printed local address. Each journal uses integer pence and one debit and credit of equal value. The fictional trip collections are deposits pending the event. The cover limit is per request. The browser role selector and decision history illustrate policy; production identity, authorisation and retention would need separate implementation.
