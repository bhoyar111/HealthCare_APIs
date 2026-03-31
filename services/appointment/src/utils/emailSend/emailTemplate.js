//  Provider Email Template
export const providerAssignmentTemplate = ({
  providerName,
  patientName,
  assignedDate,
}) => {
  return `
      <div style="font-family:Arial,sans-serif;color:#111;">
        <h2>Patient Assignment</h2>
        <p>Hello ${providerName},</p>
        <p>You have a new patient: <b>${patientName}</b>.</p>
        <p>Assigned On: ${assignedDate || "—"}</p>
        <a href="${process.env.CLIENT_BASE_PATH}" 
           style="display:inline-block;margin-top:12px;padding:8px 14px;
                  background:#3b82f6;color:#fff;text-decoration:none;border-radius:6px;">
          View Patient
        </a>
      </div>
    `;
};

//  Patient Email Template
export const patientAssignmentTemplate = ({
  patientName,
  providerName,
  assignedDate,
}) => {
  return `
      <div style="font-family:Arial,sans-serif;color:#111;">
        <h2>Expert Assignment</h2>
        <p>Hello ${patientName},</p>
        <p>An expert has been assigned to you: <b>${providerName}</b>.</p>
        <p>Assigned On: ${assignedDate || "—"}</p>
        <a href="${process.env.CLIENT_BASE_PATH}" 
           style="display:inline-block;margin-top:12px;padding:8px 14px;
                  background:#10b981;color:#fff;text-decoration:none;border-radius:6px;">
          View Expert
        </a>
      </div>
    `;
};

export const assignmentRequestTemplate = ({ patientName }) => {
  return `
  <div style="font-family: Arial, sans-serif; max-width:600px; margin:0 auto; padding:20px; border:1px solid #ddd; border-radius:8px;">
    <div style="text-align:center; margin-bottom:20px;">
      <h2 style="color:#4a4a4a;">New Patient Assignment Request</h2>
    </div>

    <div style="font-size:15px; color:#333;">
      <p>Hello Admin,</p>
      <p>
        Patient <strong>${patientName}</strong> has requested to be assigned to a suitable expert.  
      </p>
    </div>

    <div style="margin-top:25px; text-align:center;">
      <a href="${process.env.CLIENT_BASE_PATH}/assignment-control"
         style="background:#4f46e5; color:#fff; text-decoration:none; padding:12px 22px; border-radius:6px; font-weight:bold;">
        View Request
      </a>
    </div>

    <div style="margin-top:30px; font-size:13px; color:#777; text-align:center;">
      <p>Thank you,<br/>Support Team</p>
    </div>
  </div>
  `;
};

// Provider: Appointment Booked
export const appointmentBookedProvider = ({
  providerName,
  patientName,
  date,
  time,
}) => {
  return `
    <div style="font-family:Arial,sans-serif;color:#111;">
      <h2>New Appointment Booked</h2>
      <p>Hello ${providerName},</p>
      <p>You have a new appointment with <b>${patientName}</b>.</p>
      <p><b>Date:</b> ${date} <br/>
         <b>Time:</b> ${time}</p>
      <a href="${process.env.CLIENT_BASE_PATH}" 
         style="display:inline-block;margin-top:12px;padding:8px 14px;
                background:#059669;color:#fff;text-decoration:none;border-radius:6px;">
        View Appointment
      </a>
    </div>
  `;
};

// Admin: Appointment Created
export const appointmentBookedAdmin = ({
  adminName,
  patientName,
  providerName,
  date,
  time,
}) => {
  return `
    <div style="font-family:Arial,sans-serif;color:#111;">
      <h2>New Appointment Created</h2>
      <p>Hello ${adminName},</p>
      <p>An appointment has been created between <b>${patientName}</b> and <b>${providerName}</b>.</p>
      <p><b>Date:</b> ${date} <br/>
         <b>Time:</b> ${time}</p>
      <a href="${process.env.CLIENT_BASE_PATH}/admin" 
         style="display:inline-block;margin-top:12px;padding:8px 14px;
                background:#f59e0b;color:#fff;text-decoration:none;border-radius:6px;">
        View in Dashboard
      </a>
    </div>
  `;
};

// Patient: Appointment Rescheduled
export const appointmentRescheduledPatient = ({
  patientName,
  providerName,
  oldDate,
  oldTime,
  newDate,
  newTime,
}) => {
  return `
    <div style="font-family:Arial,sans-serif;color:#111;">
      <h2>Appointment Rescheduled</h2>
      <p>Hello ${patientName},</p>
      <p>Your appointment with <b>${providerName}</b> has been rescheduled.</p>
      <p><b>Old:</b> ${oldDate} at ${oldTime} <br/>
         <b>New:</b> ${newDate} at ${newTime}</p>
      <a href="${process.env.CLIENT_BASE_PATH}" 
         style="display:inline-block;margin-top:12px;padding:8px 14px;
                background:#2563eb;color:#fff;text-decoration:none;border-radius:6px;">
        View Updated Appointment
      </a>
    </div>
  `;
};

// Provider: Appointment Rescheduled
export const appointmentRescheduledProvider = ({
  providerName,
  patientName,
  oldDate,
  oldTime,
  newDate,
  newTime,
}) => {
  return `
    <div style="font-family:Arial,sans-serif;color:#111;">
      <h2>Appointment Rescheduled</h2>
      <p>Hello ${providerName},</p>
      <p>The appointment with <b>${patientName}</b> has been rescheduled.</p>
      <p><b>Old:</b> ${oldDate} at ${oldTime} <br/>
         <b>New:</b> ${newDate} at ${newTime}</p>
      <a href="${process.env.CLIENT_BASE_PATH}" 
         style="display:inline-block;margin-top:12px;padding:8px 14px;
                background:#059669;color:#fff;text-decoration:none;border-radius:6px;">
        View Updated Appointment
      </a>
    </div>
  `;
};

// Admin: Appointment Rescheduled
export const appointmentRescheduledAdmin = ({
  adminName,
  patientName,
  providerName,
  oldDate,
  oldTime,
  newDate,
  newTime,
}) => {
  return `
    <div style="font-family:Arial,sans-serif;color:#111;">
      <h2>Appointment Rescheduled</h2>
      <p>Hello ${adminName},</p>
      <p>The appointment between <b>${patientName}</b> and <b>${providerName}</b> has been rescheduled.</p>
      <p><b>Old:</b> ${oldDate} at ${oldTime} <br/>
         <b>New:</b> ${newDate} at ${newTime}</p>
      <a href="${process.env.CLIENT_BASE_PATH}/admin" 
         style="display:inline-block;margin-top:12px;padding:8px 14px;
                background:#f59e0b;color:#fff;text-decoration:none;border-radius:6px;">
        View in Dashboard
      </a>
    </div>
  `;
};

// Patient: Appointment Cancelled
export const appointmentCancelledPatient = ({
  patientName,
  providerName,
  date,
  time,
  cancelReason,
}) => {
  return `
    <div style="font-family:Arial,sans-serif;color:#111;">
      <h2>Appointment Cancelled</h2>
      <p>Hello ${patientName},</p>
      <p>Your appointment with <b>${providerName}</b> has been cancelled.</p>
      <p><b>Date:</b> ${date} <br/>
         <b>Time:</b> ${time} <br/>
         <b>Reason:</b> ${cancelReason || "Not specified"}</p>
    </div>
  `;
};

// Provider: Appointment Cancelled
export const appointmentCancelledProvider = ({
  providerName,
  patientName,
  date,
  time,
  cancelReason,
}) => {
  return `
    <div style="font-family:Arial,sans-serif;color:#111;">
      <h2>Appointment Cancelled</h2>
      <p>Hello ${providerName},</p>
      <p>The appointment with <b>${patientName}</b> has been cancelled.</p>
      <p><b>Date:</b> ${date} <br/>
         <b>Time:</b> ${time} <br/>
         <b>Reason:</b> ${cancelReason || "Not specified"}</p>
    </div>
  `;
};

// Admin: Appointment Cancelled
export const appointmentCancelledAdmin = ({
  adminName,
  patientName,
  providerName,
  date,
  time,
  cancelReason,
}) => {
  return `
    <div style="font-family:Arial,sans-serif;color:#111;">
      <h2>Appointment Cancelled</h2>
      <p>Hello ${adminName},</p>
      <p>The appointment between <b>${patientName}</b> and <b>${providerName}</b> has been cancelled.</p>
      <p><b>Date:</b> ${date} <br/>
         <b>Time:</b> ${time} <br/>
         <b>Reason:</b> ${cancelReason || "Not specified"}</p>
      <a href="${process.env.CLIENT_BASE_PATH}/admin" 
         style="display:inline-block;margin-top:12px;padding:8px 14px;
                background:#dc2626;color:#fff;text-decoration:none;border-radius:6px;">
        View in Dashboard
      </a>
    </div>
  `;
};

export const templates = {
  assignmentRequest: assignmentRequestTemplate,
  providerAssign: providerAssignmentTemplate,
  patientAssign: patientAssignmentTemplate,
  appointmentBookedAdmin: appointmentBookedAdmin,
  appointmentBookedProvider: appointmentBookedProvider,
  appointmentCancelledAdmin: appointmentCancelledAdmin,
  appointmentCancelledProvider: appointmentCancelledProvider,
  appointmentCancelledPatient: appointmentCancelledPatient,
  appointmentRescheduledAdmin: appointmentRescheduledAdmin,
  appointmentRescheduledProvider: appointmentRescheduledProvider,
  appointmentRescheduledPatient: appointmentRescheduledPatient,
};
