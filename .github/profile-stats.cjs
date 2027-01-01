'use strict';
const fs = require('node:fs');
const path = require('node:path');

// One public repository = one move. Every hop is legal, including the last to the first.
const route = [
  [0,0],[1,2],[2,0],[0,1],[2,2],[1,0],[3,1],[5,0],[7,1],[5,2],[6,0],
  [4,1],[6,2],[7,0],[5,1],[3,0],[1,1],[3,2],[4,0],[6,1],[4,2],[2,1]
];
function knight(n) {
  const i = n % route.length;
  const [x,y] = route[i];
  const [a,b] = route[(i+route.length-1)%route.length];
  const dx = (a-x)*12, dy = (b-y)*12;
  const peak = Math.min(dy,0)-5;
  const css = '<style>@media (prefers-reduced-motion:no-preference){.jumper{animation:hop .72s cubic-bezier(.25,.7,.32,1) .45s both}}'+
    '@keyframes hop{0%{transform:translate('+dx+'px,'+dy+'px)}48%{transform:translate('+(dx/2)+'px,'+peak+'px)}100%{transform:translate(0,0)}}</style>';
  return '<g id="knight" transform="translate('+(x*12)+','+(y*12)+')">'+css+
    '<g class="jumper"><path d="M.9 12.7H13V15H.9zM2 11.9Q2.7 10 5 9Q7 7.9 7 5.5L4.9 7.1L3.4 8.8L.7 7.7L.9 6.3L3.4 3L3 0L5.9 1.4Q10.7 1.4 12.2 6.9L12.7 11.9Z" fill="currentColor" stroke="none"/><circle cx="4.6" cy="4.1" r=".67" fill="#fff"/></g></g>';
}
function bars(weeks) {
  const biggest = Math.max(1,...weeks);
  return weeks.map((w,i) => {
    const h=w?Math.round(2+12*Math.sqrt(w/biggest)):2;
    const x=(i*240/weeks.length).toFixed(1);
    return '<rect x="'+x+'" y="-'+h+'" width="3.2" height="'+h+'" rx=".65" opacity="'+(w?1:.27)+'"/>';
  }).join('');
}
function checked(n) {
  if (!Number.isSafeInteger(n) || n < 0) throw Error('Missing or invalid count');
  return n;
}
function stats(publicUser, activity) {
  if (publicUser.login !== 'PhewwcCoder') throw Error('Unexpected account');
  const counts = {repos:checked(publicUser.public_repos),
    followers:checked(publicUser.followers),following:checked(publicUser.following)};
  let weeks;
  // If the secondary query fails, preserve its last known values. The REST counts still refresh.
  try {
    const user = activity.data.user;
    const cal = user.contributionsCollection.contributionCalendar;
    const totals = cal.weeks.map(w=>w.contributionDays.reduce((n,d)=>n+checked(d.contributionCount),0));
    if (totals.length>=52 && totals.length<=54 && totals.reduce((a,b)=>a+b,0)===cal.totalContributions){
      const more = {starred:checked(user.starredRepositories.totalCount),total:checked(cal.totalContributions)};
      Object.assign(counts,more);
      weeks=totals;
    }
  } catch { /* optional public activity unavailable */ }
  if (!weeks) console.warn('Keeping the previous activity chart and starred count.');
  return {counts,weeks};
}
function update(svg, data) {
  for (const [key,n] of Object.entries(data.counts)) {
    const tag=new RegExp('(id="'+key+'">)[0-9,]+(</text>)');
    if(!tag.test(svg)) throw Error('Missing field '+key);
    svg=svg.replace(tag,(_,left,right)=>left+n.toLocaleString('en-US')+right);
  }
  const piece = /<!--piece-->[\s\S]*?<!--end-piece-->/;
  if (!piece.test(svg)) throw Error('Missing knight');
  svg = svg.replace(piece,()=> '<!--piece-->'+knight(data.counts.repos)+'<!--end-piece-->');
  if(data.weeks){
    const plot=/(<g id="activity"[^>]*>)[\s\S]*?(<\/g>)/;
    if(!plot.test(svg)) throw Error('Missing chart');
    svg=svg.replace(plot,(_,a,b)=>a+bars(data.weeks)+b);
  }
  return svg;
}
if(require.main===module) {
  const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
  const data=stats(read(process.argv[2]),process.argv[3]?read(process.argv[3]):null);
  const files=['aryan.svg','aryan-dark.svg','aryan-mobile.svg','aryan-mobile-dark.svg'];
  const updates=files.map(name=>{
    const file=path.resolve(__dirname,'..',name);
    return [file,update(fs.readFileSync(file,'utf8'),data)];
  });
  for(const [file,svg] of updates) fs.writeFileSync(file,svg);
  console.log('Public repositories:',data.counts.repos);
}
module.exports={route,knight,bars,stats,update};
