import {local} from '../src/sdk.js';
const kashaf = await local();
const request = {trades:['عيادات الأسنان'],places:['Alexandria'],limit:5,megabytes:20};
const plan = await kashaf.preview(request);
console.log(plan);
if (process.argv.includes('--search')) {
  const {id}=await kashaf.search(request);
  console.log('Order',id);
  console.log(await kashaf.status(id));
}
