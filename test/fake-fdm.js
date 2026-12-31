// Stands in for Free Download Manager: notes the address it was given.
require('fs').writeFileSync(process.env.SITELINE_FDM_OUT, process.argv[2]);
