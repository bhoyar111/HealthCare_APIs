import nodemailer from "nodemailer";
import fs from "fs";
import Handlebars from "handlebars";
import { get } from "../../../config/Config.js";
import { fileURLToPath } from "url";
import path from "path";
import { templates } from "../emailSend/emailTemplate.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const sm = get(process.env.NODE_ENV).SENDEMAIL;
const transporter = nodemailer.createTransport({
  host: sm.HOST,
  port: sm.PORT,
  secure: sm.SECURE,
  auth: sm.AUTH,
});

function renderTemplate(templateName, data) {
  const filePath = path.join(__dirname, "templates", `${templateName}.hbs`);
  const source = fs.readFileSync(filePath, "utf8");
  const compiledTemplate = Handlebars.compile(source);
  return compiledTemplate(data);
}

/**
 * Send an email with dynamic options
 * @param {Object} options
 * @param {string} options.to - Recipient
 * @param {string} options.subject - Subject
 * @param {string} [options.text] - Plain text content
 * @param {string} [options.html] - Raw HTML content
 * @param {Object} [options.template] - { name: 'templateName', data: { … } }
 * @param {Array} [options.attachments] - Attachments array
 */
// export const sendEmail = ({ to, subject, text, html, template, attachments = [] }) => {
//   let finalHtml = html;

//   if (!html && template?.name) {
//     finalHtml = renderTemplate(template.name, template.data || {});
//   }
//   const mailOptions = {
//     from: sm.FROM,
//     to,
//     subject,
//     text,
//     html: finalHtml,
//     attachments,
//   };

//   return transporter.sendMail(mailOptions);
// }

export const sendEmail = async ({
  to,
  subject,
  text,
  html,
  template,
  templateName,
  dynamicData,
  attachments = [],
}) => {
  try {
    let finalHtml = html;

    // Allow templateName/dynamicData
    if (!html && (template?.name || templateName)) {
      const name = template?.name || templateName;
      const data = template?.data || dynamicData || {};

      const templateFn = templates[name];
      if (!templateFn) {
        throw new Error(`Email template '${name}' not found`);
      }
      finalHtml = templateFn(data);
    }

    const mailOptions = {
      from: sm.FROM,
      to,
      subject,
      text,
      html: finalHtml,
      attachments,
    };

    const info = await transporter.sendMail(mailOptions);

    console.log(`Email sent successfully`);
    return info;
  } catch (error) {
    console.error(`Failed to send email:`, error.message);
    throw error;
  }
};
