'use strict';
const originalFetch=window.fetch.bind(window);
window.fetch=(path,options)=>path==='/api/discovery'
 ? Promise.resolve(Response.json({leads:[]}))
 : originalFetch(path,options);
