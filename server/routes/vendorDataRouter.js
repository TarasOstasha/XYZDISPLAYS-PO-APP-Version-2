const { Router } = require('express');
const { vendorDataController } = require('../controllers');

// api/vendor — manages client/src/utils/vendorsData.js
const vendorDataRouter = Router();

vendorDataRouter.route('/').get(vendorDataController.exportVendors);

vendorDataRouter.post(
  '/save-vendors-file',
  vendorDataController.saveVendorsFile
);

module.exports = vendorDataRouter;
