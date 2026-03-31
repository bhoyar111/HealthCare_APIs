export const invoiceTemplate2 = ({
  fullName,
  status,
  amount,
  currency,
  hostedInvoiceUrl,
  invoicePdf,
  invoiceNumber,
  paymentDate,
}) => `
  <div style="font-family: Arial; padding: 20px;">
    <h2>Hello ${fullName},</h2>
    <p>Your subscription payment has been processed with the following details:</p>
    <ul>
      <li><strong>Status:</strong> ${status}</li>
      <li><strong>Amount:</strong> ${amount} ${currency}</li>
      <li><strong>Invoice Number:</strong> ${invoiceNumber || 'N/A'}</li>
      <li><strong>Date:</strong> ${paymentDate}</li>
    </ul>
    <p>You can view your invoice here: <a href="${hostedInvoiceUrl}" target="_blank">View Invoice</a></p>
    ${
      invoicePdf
        ? `<p>Or download the PDF version: <a href="${invoicePdf}" target="_blank">Download PDF</a></p>`
        : ''
    }
    <p>Thank you for your business!</p>
  </div>
`;


// utils/emailTemplates/invoiceTemplate.js
export const invoiceTemplate = ({
  fullName = "Valued Customer",
  status = "Payment Status",
  amount = "0.00",
  currency = "USD",
  hostedInvoiceUrl = "#",
  invoicePdf = null,
  invoiceNumber = "N/A",
  paymentDate = new Date().toLocaleString()
}) => {
  return `
    <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #333;">
      <h2 style="color: #4CAF50;">Hello ${fullName},</h2>
      <p>Your subscription payment status: <strong>${status}</strong></p>
      
      <table style="width: 100%; border-collapse: collapse; margin-top: 15px;">
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd;"><strong>Invoice Number:</strong></td>
          <td style="padding: 8px; border: 1px solid #ddd;">${invoiceNumber}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd;"><strong>Amount Paid:</strong></td>
          <td style="padding: 8px; border: 1px solid #ddd;">${amount} ${currency}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd;"><strong>Payment Date:</strong></td>
          <td style="padding: 8px; border: 1px solid #ddd;">${paymentDate}</td>
        </tr>
      </table>

      <p style="margin-top: 15px;">
        You can view your invoice details here:
        <a href="${hostedInvoiceUrl}" style="color: #1E88E5;">View Invoice Online</a>
      </p>

      ${invoicePdf ? `
        <p>
          Download PDF invoice:
          <a href="${invoicePdf}" style="color: #1E88E5;">Download PDF</a>
        </p>
      ` : ''}

      <p style="margin-top: 20px;">Thank you for your payment!</p>
    </div>
  `;
};
