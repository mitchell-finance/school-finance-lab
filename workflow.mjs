export function showProgress(index) {
  document.querySelectorAll('.steps li').forEach((item,i) => {
    item.classList.toggle('done', i < index);
    if (i === index) item.setAttribute('aria-current','step');
    else item.removeAttribute('aria-current');
  });
}
export const money = pence => new Intl.NumberFormat('en-GB', {
  style:'currency',currency:'GBP',minimumFractionDigits:0,maximumFractionDigits:2
}).format(pence/100);
