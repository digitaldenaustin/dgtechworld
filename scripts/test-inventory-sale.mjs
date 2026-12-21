// Offline only. Supply @electric-sql/pglite in the test environment.
import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import assert from "node:assert/strict";
const db=new PGlite();
const migration=suffix=>{
  const dir="supabase/migrations/";
  return fs.readFileSync(dir+fs.readdirSync(dir).find(f=>f.endsWith(suffix+".sql")),"utf8");
};
const schema=migration("0003_clean_rebuild");
await db.exec("create role authenticated; create role anon;create function public.is_admin() returns boolean language sql as $$select current_user='postgres'$$;");
for(const table of ["products","customers","sales","listings"]){
  const start=schema.indexOf("create table public."+table+" (");
  assert(start>=0);
  await db.exec(schema.slice(start,schema.indexOf("\n);",start)+3));
}
await db.exec("alter table products add column accessories_cost_cents integer default 0, add column cost_verified boolean default false;alter table listings add column sold_date date;");
const sql=migration("20261221044543_inventory_sale");
await db.exec(sql);await db.exec(sql);
const id=(await db.query("insert into products(slug,title,category,status,is_published,cost_cents,repair_cost_cents,cost_verified) values('unit','QA','Phones','available',true,30000,500,true) returning id")).rows[0].id;
const entry={product_id:id,channel:"local",sold_at:"2026-12-19",sale_price_cents:45000,cost_cents:30500,fees_cents:0,shipping_cents:0,packaging_cents:0,tax_cents:0,other_expenses_cents:0};
const sell=()=>db.query("select record_inventory_sale($1::jsonb,30000)",[JSON.stringify(entry)]);
await db.exec("set role anon");await assert.rejects(sell(),/permission denied/);
await db.exec("reset role;set role authenticated");await assert.rejects(sell(),/Administrator required/);
await db.exec("reset role");
await db.query("insert into listings(product_id,channel,status) values ($1,'local','live'),($1,'local','draft')",[id]);
await assert.rejects(sell(),/unique constraint/);
assert.equal((await db.query("select count(*)::int n from sales")).rows[0].n,0);
assert.equal((await db.query("select is_published from products")).rows[0].is_published,true);
await db.exec("delete from listings where status='draft'");
await sell();
await assert.rejects(sell(),/previous sales/);
assert.deepEqual((await db.query("select p.is_published,p.status,l.status as listing,s.net_profit_cents from products p join listings l on l.product_id=p.id join sales s on s.product_id=p.id")).rows,[{is_published:false,status:"sold",listing:"sold",net_profit_cents:14500}]);
await db.close();
console.log("Inventory sale, role restrictions, rollback, duplicate prevention and generated profit passed");
