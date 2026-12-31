export function formatLeads(rows, format='json') {
  if (format==='json') return JSON.stringify(rows,null,2);
  if (format!=='csv') throw Error('Choose csv or json');
  const columns=['id','grade','name','person','candidate','title','role','email','email_is_theirs','proof','phone','phone_is_theirs','whatsapp','trade_name','city_name','country','address','site','rating','reviews','person_sources','permission','evidence'];
  function cell(x) {
    let s = x == null ? '' : typeof x === 'object' ? JSON.stringify(x) : String(x);
    if (/^[\s\uFEFF]*[=+@\-]/u.test(s)||/^[\r\n\t]/.test(s)) s="'"+s;
    return '"' + s.replaceAll('"','""') + '"';
  }
  return '\uFEFF' + [columns.join(','), ...rows.map(row=>columns.map(k=>cell(row[k])).join(','))].join('\r\n')+'\r\n';
}
