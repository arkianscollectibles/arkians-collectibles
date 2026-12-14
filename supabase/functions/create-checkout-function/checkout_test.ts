import assert from "node:assert/strict";
import { createCheckoutHandler } from "./checkout.ts";
import catalogue from "../_shared/product-prices.json" with { type: "json" };

type Deps = Parameters<typeof createCheckoutHandler>[0];
function fixture(cart: unknown[], validUser = true, cartError: unknown = null, publishableOnly = false) {
  const captured: { userFilter?: unknown; stripeParams?: Record<string, any>; stripeCalls: number } = { stripeCalls: 0 };
  const env: Record<string, string> = {
    STRIPE_SECRET_KEY: "test-placeholder-not-a-real-key", SUPABASE_URL: "https://example.supabase.co",
    ...(publishableOnly ? {SUPABASE_PUBLISHABLE_KEYS: JSON.stringify({default:"test-publishable"})} : {SUPABASE_ANON_KEY:"test-public"}),
  };
  const client = {
    auth: {getUser: () => Promise.resolve({data: {user: validUser ? {id: "user-A", email:"buyer@example.invalid"} : null}, error: null})},
    from: (table: string) => {
      assert.equal(table, "cart");
      return {select: () => ({eq: (column: string, value: unknown) => {
        assert.equal(column, "user_id"); captured.userFilter = value;
        return Promise.resolve({data: cart, error: cartError});
      }})};
    },
  };
  const handler = createCheckoutHandler({
    env: name => env[name],
    createSupabaseClient: (() => client) as unknown as Deps["createSupabaseClient"],
    createStripeClient: (() => ({checkout: {sessions: {create: (params: Record<string, any>) => {
      captured.stripeCalls++; captured.stripeParams = params;
      return Promise.resolve({url:"https://checkout.stripe.com/test-placeholder"});
    }}}})) as unknown as Deps["createStripeClient"],
  });
  return {handler, captured};
}
function request(body: unknown = {}, authorized = true) {
  return new Request("https://example.invalid/functions/v1/create-checkout-function", {
    method:"POST", headers: {"Content-Type":"application/json", ...(authorized ? {Authorization:"Bearer test-user-session"} : {})},
    body:JSON.stringify(body),
  });
}

Deno.test("all available products have server-authoritative prices", async () => {
  const cart = Object.entries(catalogue.products).filter(([, p]) => p.price_cents !== null && p.availability === "InStock").map(([id])=>({coin_id:Number(id),quantity:1}));
  const {handler,captured} = fixture(cart);
  const response = await handler(request({price_cents:1,user_id:"user-B"}));
  assert.equal(response.status,200); assert.equal(captured.userFilter,"user-A");
  const params = captured.stripeParams!;
  assert.equal(params.line_items.length,cart.length);
  assert.equal(params.line_items[0].price_data.product_data.name, "2 Euro The 600th anniversary of the crowning of Barbara Celjska");
  assert.equal(params.line_items.reduce((sum:number,item:any)=>sum+item.price_data.unit_amount,0),Object.values(catalogue.products).reduce((sum, product) => sum + (product.price_cents ?? 0), 0));
  assert.equal(params.line_items[0].price_data.unit_amount,catalogue.products[1].price_cents);
  assert.equal(params.shipping_options[0].shipping_rate_data.fixed_amount.amount,catalogue.shipping_cents);
  assert.equal(params.customer_email,"buyer@example.invalid");
  assert.equal(params.client_reference_id,"user-A");
  assert.equal(params.success_url,"https://arkianscollectibles.com/success.html?session_id={CHECKOUT_SESSION_ID}");
  assert.equal(params.cancel_url,"https://arkianscollectibles.com/cart.html");
});
Deno.test("quantity and public-key fallback are preserved", async () => {
  const {handler,captured}=fixture([{coin_id:7,quantity:2}],true,null,true);
  assert.equal((await handler(request())).status,200);
  assert.equal(captured.stripeParams!.line_items[0].quantity,2);
  assert.equal(captured.stripeParams!.line_items[0].price_data.unit_amount,catalogue.products[7].price_cents);
});
Deno.test("missing or invalid sessions never create a Stripe session", async () => {
  for(const authorized of [false,true]) {
    const {handler,captured}=fixture([{coin_id:1,quantity:1}],false);
    assert.equal((await handler(request({},authorized))).status,401); assert.equal(captured.stripeCalls,0);
  }
});
Deno.test("unknown IDs and invalid quantities are rejected before calling Stripe", async () => {
  for(const item of [{coin_id:9999,quantity:1},{coin_id:1,quantity:0},{coin_id:1,quantity:101},{coin_id:1,quantity:1.5},{coin_id:1.5,quantity:1}]) {
    const {handler,captured}=fixture([item]);
    assert.equal((await handler(request())).status,400); assert.equal(captured.stripeCalls,0);
  }
});
Deno.test("empty carts and cart permission errors do not create payment sessions", async () => {
  for(const [cart,error,status] of [[[],null,400],[[{coin_id:1,quantity:1}],{message:"permission denied"},500]] as const) {
    const {handler,captured}=fixture([...cart],true,error);
    assert.equal((await handler(request())).status,status); assert.equal(captured.stripeCalls,0);
  }
});
Deno.test("preflight and unsupported methods never invoke payment creation", async () => {
  const {handler,captured}=fixture([]);
  assert.equal((await handler(new Request("https://example.invalid",{method:"OPTIONS"}))).status,200);
  assert.equal((await handler(new Request("https://example.invalid"))).status,405);
  assert.equal(captured.stripeCalls,0);
});

Deno.test("every unpriced or out-of-stock coin is rejected before Stripe", async () => {
  for (const [id, product] of Object.entries(catalogue.products)) {
    if (product.price_cents !== null && product.availability === "InStock") continue;
    const {handler,captured} = fixture([{coin_id:Number(id),quantity:1}]);
    assert.equal((await handler(request())).status,409, `Unavailable coin ${id} reached checkout`);
    assert.equal(captured.stripeCalls,0);
  }
});
Deno.test("a mixed cart cannot pay for available and unavailable items together", async () => {
  const unavailable = Object.entries(catalogue.products).find(([,p]) => p.price_cents === null)!;
  const {handler,captured} = fixture([{coin_id:1,quantity:1},{coin_id:Number(unavailable[0]),quantity:1}]);
  assert.equal((await handler(request())).status,409);
  assert.equal(captured.stripeCalls,0);
});


Deno.test("all 33 Greek uncoloured issues use the owner's explicit December prices", async () => {
  // Independent transcription of the priced Greek rows, not derived from the catalogue.
  const expected: Record<number, number> = {
    44:300,65:300,73:450,74:350,
    76:250,77:250,78:300,79:300,80:300,81:300,82:380,83:450,
    84:550,85:550,86:550,87:550,88:650,89:500,90:700,91:700,
    92:1100,93:700,94:1000,95:700,96:800,97:600,98:550,99:700,
    100:650,101:600,102:600,103:500,104:350,
  };
  const products: Record<string, any> = catalogue.products;
  const greek = Object.entries(products).filter(([,p])=>p.country === "Greece" && p.colored === false);
  assert.equal(greek.length,33);
  assert.deepEqual(greek.map(([id])=>Number(id)).sort((a,b)=>a-b),Object.keys(expected).map(Number).sort((a,b)=>a-b));
  for (const [id,p] of greek) {
    assert.equal(p.price_cents,expected[Number(id)],`Wrong owner price for Greek issue ${id}`);
    assert.equal(p.availability,"InStock");
    assert.ok(p.nameEl && /[Α-Ωα-ω]/.test(p.nameEl));
  }
  const cart = greek.map(([id])=>({coin_id:Number(id),quantity:1}));
  const {handler,captured}=fixture(cart);
  assert.equal((await handler(request({price_cents:1}))).status,200);
  const params=captured.stripeParams!;
  assert.equal(params.line_items.length,33);
  for (const [index,item] of cart.entries()) {
    assert.equal(params.line_items[index].price_data.unit_amount,expected[item.coin_id]);
    assert.equal(params.line_items[index].quantity,1);
    assert.ok(params.line_items[index].price_data.product_data.name.endsWith("(Uncoloured)"));
  }
  assert.equal(params.line_items.reduce((sum:number,item:any)=>sum+item.price_data.unit_amount*item.quantity,0),17530);
  assert.equal(params.shipping_options[0].shipping_rate_data.fixed_amount.amount,300);
  assert.equal(products[75].price_cents,1200,"Ireland set must retain its separately supplied price");
  assert.equal(products[75].availability,"InStock");
  for(const id of [12,17,23,27,35]) { assert.equal(products[id].price_cents,null); assert.equal(products[id].availability,"OutOfStock"); }
});

Deno.test("December 14 screenshot prices reach Stripe with the correct editions", async () => {
  const expected: Record<number, number> = {
    105:300,58:400,106:400,57:400,14:1000,3:1000,21:1000,15:1000,
    13:1000,107:1000,108:1000,109:1000,110:1000,1:1000,111:1000,
    19:1000,20:1000,112:1000,113:400,114:400,115:3200,52:600,
    50:500,116:400,117:400,118:450,119:550,120:600,38:450,51:400,
    40:400,121:500,122:500,
  };
  const cart=Object.keys(expected).map(id=>({coin_id:Number(id),quantity:1}));
  const {handler,captured}=fixture(cart);
  assert.equal((await handler(request({price_cents:1}))).status,200);
  assert.equal(captured.stripeCalls,1);
  const params=captured.stripeParams!;
  assert.equal(params.line_items.length,33);
  for(const [index,item] of cart.entries()) {
    assert.equal(params.line_items[index].price_data.unit_amount,expected[item.coin_id]);
    const product=(catalogue.products as Record<string,any>)[item.coin_id];
    assert.equal(product.availability,"InStock");
    assert.equal(params.line_items[index].price_data.product_data.name,product.colored ? product.name : `${product.name} (Uncoloured)`);
  }
  assert.equal(params.line_items.reduce((sum:number,item:any)=>sum+item.price_data.unit_amount,0),25250);
  assert.equal(params.shipping_options[0].shipping_rate_data.fixed_amount.amount,300);
});

