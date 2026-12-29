import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";

const collect=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>{
 const file=path.join(dir,e.name);
 return e.isDirectory()?collect(file):[file.replace(/\\/g,"/")];
});
assert.ok(fs.existsSync("dist/index.html"),"Pages bundle missing: run build-pages first");
const m=JSON.parse(fs.readFileSync("governance/site-publications.json","utf8"));
const ids=[...m.published_case_ids,...(m.published_method_ids??[])];
const expected=["index.html","openfive.html","manifest.webmanifest","service-worker.js","experience-index.js",...collect("assets"),
 ...ids.map(id=>"experience/"+id+".html")].sort();
const actual=collect("dist").map(file=>file.slice("dist/".length)).sort();
assert.deepEqual(actual,expected,"Pages artifact file list differs from explicit allowlist");
for(const name of expected){
 if(name.startsWith("experience/")||name==="experience-index.js")continue;
 assert.deepEqual(fs.readFileSync("dist/"+name),fs.readFileSync(name),
  "Website original file changed during packaging: "+name);
}
const prefix="window.FIVE_PUBLIC_EXPERIENCES=";
const js=fs.readFileSync("dist/experience-index.js","utf8").trim();
assert.ok(js.startsWith(prefix)&&js.endsWith(";"),"Invalid generated index");
const entries=JSON.parse(js.slice(prefix.length,-1));
assert.deepEqual(entries.map(x=>x.id).sort(),ids.slice().sort(),"Index includes unapproved or missing content");
for(const e of entries){assert.ok(typeof e.title==="string"&&["methods","cases","tools"].includes(e.category));}
for(const name of ["README.md","governance/PUBLICATION.md",
 "docs/GitHub_中文使用手册_2026-10.md","experience/README.md","scripts/build-pages.mjs"])
 assert.ok(!actual.includes(name),"Non-site content was published: "+name);
console.log("PASS: "+actual.length+" approved Pages files, byte-identical original HTML/CSS/JS/SVG");
