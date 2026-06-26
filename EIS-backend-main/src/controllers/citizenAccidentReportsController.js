const { query } = require('../db');

exports.submitReport = async (req, res) => {
  try {
    const { fullName, phoneNumber, description, latitude, longitude } = req.body;
    const photo = req.file;

    if (!fullName || !phoneNumber || !photo) {
      return res.status(400).json({
        success: false,
        message: 'Name, phone number, and photo are required.'
      });
    }

    const photoUrl = `${req.protocol}://${req.get('host')}/uploads/citizen-reports/${photo.filename}`;
    
    // Default values if location is missing
    const lat = latitude && !isNaN(parseFloat(latitude)) ? parseFloat(latitude) : null;
    const lng = longitude && !isNaN(parseFloat(longitude)) ? parseFloat(longitude) : null;

    const sql = `
      INSERT INTO emergency_alerts 
        (alert_type, source, status, reporter_name, reporter_phone, description, photo_url, latitude, longitude, created_at, updated_at)
      OUTPUT INSERTED.id
      VALUES 
        (@alertType, @source, @status, @reporterName, @reporterPhone, @description, @photoUrl, @lat, @lng, GETDATE(), GETDATE())
    `;

    const params = {
      alertType: 'CITIZEN_ACCIDENT_REPORT',
      source: 'EIS_MOBILE_APP',
      status: 'PENDING',
      reporterName: fullName,
      reporterPhone: phoneNumber,
      description: description || null,
      photoUrl: photoUrl,
      lat: lat,
      lng: lng
    };

    const result = await query(sql, params);
    const insertId = result.recordset[0].id;

    res.status(201).json({
      success: true,
      message: 'Citizen accident report created successfully',
      alert: {
        id: insertId,
        alertType: 'CITIZEN_ACCIDENT_REPORT',
        source: 'EIS_MOBILE_APP',
        status: 'PENDING',
        reporterName: fullName,
        reporterPhone: phoneNumber,
        description: description,
        photoUrl: photoUrl,
        location: {
          latitude: lat,
          longitude: lng
        },
        createdAt: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('Error submitting citizen report:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit report. Please try again.'
    });
  }
};
