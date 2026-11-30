import { useState } from 'react'
import { Formik, Form, Field, ErrorMessage } from 'formik'
import Button from 'react-bootstrap/Button'
import Modal from 'react-bootstrap/Modal'
import { ADD_VENDOR_SCHEMA } from '../../utils/orderValidationSchema'
import { VENDOR_LIST } from '../../utils/vendorsData'
import { appendVendor } from '../../utils/mergeVendorsFromCsv'
import { saveVendorsFile } from '../../api'
import styles from '../../pages/Vendor/Vendor.module.scss'

const INITIAL_VALUES = {
  name: '',
  address: '',
  discount: 0,
  code: '',
  shipInfo: 'Ground on UPS B356D3',
  shipInfoDescription:
    'Declare value with UPS\n(DO NOT show on customer label)',
  email: '',
}

function AddVendorPopUp({ onAdded }) {
  const [show, setShow] = useState(false)
  const [status, setStatus] = useState(null)

  const handleClose = () => {
    setShow(false)
    setStatus(null)
  }

  const handleShow = () => {
    setStatus(null)
    setShow(true)
  }

  const onSubmit = async (values, { setSubmitting, resetForm }) => {
    setStatus(null)
    try {
      const merged = appendVendor(VENDOR_LIST, values)
      await saveVendorsFile(merged)
      setStatus({ ok: true, message: 'Vendor saved to vendorsData.js' })
      resetForm()
      onAdded?.()
      setTimeout(() => {
        handleClose()
        window.location.reload()
      }, 800)
    } catch (e) {
      setStatus({
        ok: false,
        message: e?.response?.data?.message || e?.message || 'Save error',
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <Button variant="primary" type="button" onClick={handleShow}>
        Add Vendor
      </Button>

      <Modal show={show} onHide={handleClose} centered size="lg">
        <Modal.Header closeButton>
          <Modal.Title>Add Vendor</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Formik
            initialValues={INITIAL_VALUES}
            validationSchema={ADD_VENDOR_SCHEMA}
            onSubmit={onSubmit}
          >
            {({ isSubmitting }) => (
              <Form className={styles.formGrid}>
                <div className={styles.formField}>
                  <label htmlFor="name">Name</label>
                  <Field id="name" name="name" placeholder="Emerald Carpets, Inc." />
                  <ErrorMessage name="name" component="div" className={styles.fieldError} />
                </div>

                <div className={styles.formField}>
                  <label htmlFor="code">Code</label>
                  <Field id="code" name="code" placeholder="ec" />
                  <span className={styles.hint}>Short prefix used to match product codes</span>
                  <ErrorMessage name="code" component="div" className={styles.fieldError} />
                </div>

                <div className={styles.formField}>
                  <label htmlFor="address">Address</label>
                  <Field
                    as="textarea"
                    id="address"
                    name="address"
                    placeholder={'Emerald Carpets, Inc.\n2860 N Dug Gap Rd SW.\nDalton, GA 30720-4946\n(800) 235-9902'}
                  />
                  <ErrorMessage name="address" component="div" className={styles.fieldError} />
                </div>

                <div className={styles.formField}>
                  <label htmlFor="discount">Discount (%)</label>
                  <Field id="discount" name="discount" type="number" />
                  <ErrorMessage name="discount" component="div" className={styles.fieldError} />
                </div>

                <div className={styles.formField}>
                  <label htmlFor="shipInfo">Ship info</label>
                  <Field id="shipInfo" name="shipInfo" />
                  <ErrorMessage name="shipInfo" component="div" className={styles.fieldError} />
                </div>

                <div className={styles.formField}>
                  <label htmlFor="shipInfoDescription">Ship info description</label>
                  <Field as="textarea" id="shipInfoDescription" name="shipInfoDescription" />
                  <ErrorMessage
                    name="shipInfoDescription"
                    component="div"
                    className={styles.fieldError}
                  />
                </div>

                <div className={styles.formField}>
                  <label htmlFor="email">Email</label>
                  <Field
                    id="email"
                    name="email"
                    placeholder="fowens@emeraldcarpets.com; bhenderson@emeraldcarpets.com"
                  />
                  <span className={styles.hint}>Separate multiple emails with ; or ,</span>
                  <ErrorMessage name="email" component="div" className={styles.fieldError} />
                </div>

                {status?.message && (
                  <div className={status.ok ? styles.success : styles.error}>
                    {status.message}
                  </div>
                )}

                <div className={styles.actions}>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? 'Saving...' : 'Save Vendor'}
                  </Button>
                  <Button variant="secondary" type="button" onClick={handleClose}>
                    Cancel
                  </Button>
                </div>
              </Form>
            )}
          </Formik>
        </Modal.Body>
      </Modal>
    </>
  )
}

export default AddVendorPopUp
