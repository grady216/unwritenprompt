// Imported only by the integration test process. Never imported by the app.
const originalFetch=globalThis.fetch;
globalThis.fetch=async(input,options)=>{
 if(String(input)==='https://api.openai.com/v1/responses'){
  const body=JSON.parse(options.body);
  await new Promise(resolve=>setTimeout(resolve,200));
  if(body.input[0].content[0].text.includes('TEST_PROVIDER_FAILURE'))return new Response('{}',{status:500});
  return Response.json({output:[{content:[{type:'output_text',text:'Subject: Test reference\nFull prompt: A deterministic integration fixture.'}]}]});
 }
 return originalFetch(input,options);
};
