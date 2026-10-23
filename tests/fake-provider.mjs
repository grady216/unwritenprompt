// Deterministic provider fixture; never calls a paid AI API.
const originalFetch=globalThis.fetch;
globalThis.fetch=async(input,options)=>{
 const url=String(input);
 if(url.startsWith('https://generativelanguage.googleapis.com/')){
  const body=JSON.parse(options.body);
  const notes=body.contents?.[0]?.parts?.[0]?.text||'';
  await new Promise(resolve=>setTimeout(resolve,200));
  if(notes.includes('TEST_PROVIDER_FAILURE'))return Response.json({error:{message:'fixture failure'}},{status:400});
  return Response.json({candidates:[{content:{parts:[{text:'Subject: Test reference\\nFull prompt: A deterministic integration fixture.'}]}}]});
 }
 return originalFetch(input,options);
};
