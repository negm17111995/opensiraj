// Six separate answers about an address, from 0 to 100. Empty where nobody knows.
const marks={email_takes_mail:'valid',email_exists:'exists',email_of_company:'company',email_of_person:'person',email_up_to_date:'fresh',email_suits_offer:'purpose'};

export function formatLeads(rows, format='json') {
  if (format==='json') return JSON.stringify(rows,null,2);
  if (format!=='csv') throw Error('Choose csv or json');
  const columns=['id','grade','name','person','candidate','title','role','email','email_is_theirs','proof','phone','phone_is_theirs','whatsapp','trade_name','city_name','country','address','site','rating','reviews','fit','person_sources','permission','evidence',...Object.keys(marks),'manual_ready'];
  const value=(row,k)=>k in marks ? row.marks?.find(m=>m.id===marks[k])?.score : row[k];
  function cell(x) {
    let s = x == null ? '' : typeof x === 'object' ? JSON.stringify(x) : String(x);
    if (/^[\s\uFEFF]*[=+@\-]/u.test(s)||/^[\r\n\t]/.test(s)) s="'"+s;
    return '"' + s.replaceAll('"','""') + '"';
  }
  return '\uFEFF' + [columns.join(','), ...rows.map(row=>columns.map(k=>cell(value(row,k))).join(','))].join('\r\n')+'\r\n';
}
