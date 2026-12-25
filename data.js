// =====================================================
//  DATA LOADER
//  The bikes and services now live in data/bikes.json and data/services.json.
//  The admin panel (Pages CMS) edits those files, and this loads them.
//  script.js and bikes3d.js wait for "dataReady" before using the data.
// =====================================================

window.dataReady = Promise.all([
  fetch("data/services.json").then(r => r.json()),
  fetch("data/bikes.json").then(r => r.json())
]).then(([servicesData, bikesData]) => {
  window.services = servicesData || [];
  window.bikes = bikesData || [];
}).catch(err => {
  console.error("Could not load the data files. Open the site with Live Server, not by double-clicking.", err);
  window.services = [];
  window.bikes = [];
});
