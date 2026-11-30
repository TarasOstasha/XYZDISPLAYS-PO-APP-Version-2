import { useState } from 'react'
import { Formik } from 'formik'
import Header from '../../components/Header'
import Footer from '../../components/Footer'
import AddVendorPopUp from '../../components/AddVendorPopUp'
import styles from './Vendor.module.scss'
import { IMPORT_OPTION_SCHEMA } from '../../utils/orderValidationSchema'
import { saveVendorsFile, exportVendorsCsv } from '../../api'
import { VENDOR_LIST } from '../../utils/vendorsData'
import {
  parseVendorCsvFile,
  mergeVendorsFromCsv,
  REQUIRED_VENDOR_CSV_COLUMNS,
} from '../../utils/mergeVendorsFromCsv'

const CSV_FIELD_INFO = {
  name: 'Vendor display name',
  address: 'Full mailing / contact address (use newlines in quoted CSV cells)',
  discount: 'Discount percent (0–100)',
  code: 'Short vendor code / product prefix (unique key for updates)',
  shipInfo: 'Default shipping method label',
  shipInfoDescription: 'Extra ship instructions shown on the PO',
  email: 'One or more emails separated by ; or ,',
}

function Vendor() {
  const initialValues = {
    file: null,
  }
  const [exportStatus, setExportStatus] = useState(null)
  const [isExporting, setIsExporting] = useState(false)

  const handleSubmit = async (values) => {
    if (!values.file) return

    const rows = await parseVendorCsvFile(values.file)
    const merged = mergeVendorsFromCsv(VENDOR_LIST, rows)
    await saveVendorsFile(merged)
  }

  const handleExport = async () => {
    setExportStatus(null)
    setIsExporting(true)
    try {
      const response = await exportVendorsCsv()
      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', 'vendorsData.csv')
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
      setExportStatus({ ok: true, message: 'Exported successfully' })
    } catch (e) {
      setExportStatus({ ok: false, message: e?.message || 'Export error' })
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div>
      <Header />
      <div className={styles.vendorWrapper}>
        <h1>Import / Export Vendors</h1>
        <Formik
          initialValues={initialValues}
          validationSchema={IMPORT_OPTION_SCHEMA}
          onSubmit={async (values, { setSubmitting, setStatus }) => {
            setStatus(undefined)
            try {
              await handleSubmit(values)
              setStatus({ ok: true, message: 'Uploaded successfully' })
              setTimeout(() => window.location.reload(), 800)
            } catch (e) {
              setStatus({ ok: false, message: e?.message || 'Upload error' })
            } finally {
              setSubmitting(false)
            }
          }}
        >
          {({
            handleSubmit,
            setFieldValue,
            values,
            errors,
            touched,
            isSubmitting,
            status,
          }) => (
            <form onSubmit={handleSubmit} className={styles.importForm}>
              <label className={styles.fileLabel}>
                Attach CSV file
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={(e) => {
                    const file = e.currentTarget.files?.[0] ?? null
                    setFieldValue('file', file)
                  }}
                />
              </label>

              {values.file && (
                <div className={styles.fileInfo}>
                  Selected: <b>{values.file.name}</b>
                </div>
              )}

              {touched.file && errors.file && (
                <div className={styles.error}>{String(errors.file)}</div>
              )}

              <div className={styles.actions}>
                <button type="submit" disabled={isSubmitting || !values.file}>
                  {isSubmitting ? 'Uploading...' : 'Import'}
                </button>
                <button
                  type="button"
                  onClick={handleExport}
                  disabled={isExporting}
                >
                  {isExporting ? 'Exporting...' : 'Export CSV'}
                </button>
                <AddVendorPopUp />
              </div>

              {status?.message && (
                <div className={status.ok ? styles.success : styles.error}>
                  {status.message}
                </div>
              )}
              {exportStatus?.message && (
                <div className={exportStatus.ok ? styles.success : styles.error}>
                  {exportStatus.message}
                </div>
              )}
            </form>
          )}
        </Formik>

        <section className={styles.fieldsSection}>
          <h2>Required import fields</h2>
          <table className={styles.fieldsTable}>
            <thead>
              <tr>
                <th>CSV column</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              {REQUIRED_VENDOR_CSV_COLUMNS.map((col) => (
                <tr key={col}>
                  <td>
                    <code>{col}</code>
                  </td>
                  <td>{CSV_FIELD_INFO[col] ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className={styles.example}>
            Example email cell:{' '}
            <code>fowens@emeraldcarpets.com; bhenderson@emeraldcarpets.com</code>
          </p>
        </section>
      </div>
      <Footer />
    </div>
  )
}

export default Vendor
