import * as yup from 'yup'

let currentDate = new Date()
let maxDate = currentDate.setMonth(currentDate.getMonth() + 3)

export const ORDER_VALIDATION_SCHEMA = yup.object({
  //fullName: yup.string('Allow values just a string').min(2, 'Min length is 2 symbols').max(10, 'Max length is 10 symbols').required('Full Name Is Required'),
  //date: yup.date().min(new Date(), 'Please choose valid date').max(new Date(maxDate), 'The maximum allowable date should not exceed a three-month period from the current date').required()
  po: yup
    .string('Allow values just a number')
    .min(5, 'Min 5 symbols')
    .max(10, 'Max 10 symbols at this moment')
    .required('PO Number Is Required'),
  reprint: yup.string().required('Please choose Yes or No'),
  // ship: yup.string().required('Please choose Shipping Method'),
  orderNotes: yup.string().when('reprint', {
    is: 'yes',
    then: (schema) =>
      schema
        .required('Order Notes are required when reprinting')
        .test(
            'has-extra-content',
            'You must add more details after "Reprint for prior order:"',
            (val) => val && val.trim() !== 'Reprint for prior order:' && val.trim().length > 23
          ),
    otherwise: (schema) => schema,
  }),
})

export const ADD_CUSTOM_PRODUCT = yup.object({
  productCode: yup.string().required('productCode is required'),
  vendorCode: yup.string().required('vendorCode is required'),
  productName: yup.string().required('productName is required'),
  quantity: yup.number('Quantity must be a number').required(),
  webPrice: yup
    .number()
    .typeError('Vendor Price must be a number')
    .required('Vendor Price is required'), //.positive('Vendor Price must be a positive number'),
  Vendor_Price: yup
    .number()
    .typeError('Vendor Price must be a number')
    .required('Vendor Price is required'), //.positive('Vendor Price must be a positive number'),
  discount: yup
    .number('Please enter discount from 0 to 100')
    .required('discount is required')
    .min(0)
    .max(100),
})

export const LOGIN_VALIDATION_SCHEMA = yup.object({
  login: yup.string().required('Login is required').min(3),
  password: yup.string().required('Password is required').min(3),
})

export const ADD_OPTION_SCHEMA = yup.object({
  options_id: yup.number().required('Option id is required').min(3),
  product_code: yup.string().required('productCode is required'),
  price: yup
    .number()
    .typeError('Price must be a number')
    .required('Price is required'),
  quantity: yup.number('Quantity must be a number').required(),
  is_default: yup.boolean().required(),
})

export const IMPORT_OPTION_SCHEMA = yup.object({
  file: yup.mixed()
    .required('CSV file is required')
    .test('fileType', 'Only .csv files are allowed', (value) => {
      if (!value) return false
      const isCsvByMime = value.type === 'text/csv'
      const isCsvByExt = value.name.toLowerCase().endsWith('.csv')
      return isCsvByMime || isCsvByExt
    }),
})

export const ADD_VENDOR_SCHEMA = yup.object({
  name: yup.string().required('Name is required').min(2),
  address: yup.string().required('Address is required').min(5),
  discount: yup
    .number()
    .typeError('Discount must be a number')
    .required('Discount is required')
    .min(0)
    .max(100),
  code: yup
    .string()
    .required('Code is required')
    .matches(/^[a-zA-Z0-9_-]+$/, 'Code must be alphanumeric'),
  shipInfo: yup.string().required('Ship info is required'),
  shipInfoDescription: yup.string(),
  email: yup.string().required('At least one email is required'),
})

// .test('is-decimal','Vendor Price must have maximum 2 digits after the decimal point',value => (value === undefined || value === null || /^\d+(\.\d{1,2})?$/.test(value.toString())))),
// .matches(/^\d+(\.\d{1,2})?$/)
