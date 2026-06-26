exports.sendPasswordResetEmail = async (phone, token) => {
  console.log(`Password reset token for ${phone}: ${token}`);
  return Promise.resolve();
};

exports.sendDispatchNotification = async (agency, report) => {
  console.log(`Dispatch notify ${agency} for report ${report.id}`);
  return Promise.resolve();
};
