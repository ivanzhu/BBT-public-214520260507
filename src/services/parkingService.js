const { ParkingSnapshot, AlertTicket } = require('../models');

function detectAlerts(payload) {
  const alerts = [];
  if (payload.unlicensedVehicles?.length) {
    alerts.push('unlicensed_vehicle');
  }
  if (payload.overtimeVehicles?.length) {
    alerts.push('overtime_parking');
  }
  if (payload.unpaidVehicleIds?.length) {
    alerts.push('unpaid_fee');
  }
  if (payload.duplicateRecordCount > 0) {
    alerts.push('duplicate_record');
  }
  if (payload.dataMismatch === true) {
    alerts.push('data_inconsistency');
  }
  return alerts;
}

async function createParkingSnapshot(payload) {
  const totalSpots = Number(payload.totalSpots);
  const occupiedSpots = Number(payload.occupiedSpots);
  const remainingSpots = Math.max(totalSpots - occupiedSpots, 0);
  const turnoverRate = totalSpots > 0 ? Number((occupiedSpots / totalSpots).toFixed(4)) : 0;
  const snapshot = await ParkingSnapshot.create({
    source: payload.source || 'manual',
    totalSpots,
    occupiedSpots,
    turnoverRate,
  });

  const alerts = detectAlerts(payload);
  const tickets = [];
  for (const kind of alerts) {
    tickets.push(await AlertTicket.create({ snapshotId: snapshot.id, kind }));
  }

  return {
    snapshot,
    remainingSpots,
    turnoverRate,
    alerts: tickets,
  };
}

module.exports = {
  createParkingSnapshot,
};
