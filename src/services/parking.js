export async function recordSnapshot(models, payload) {
  const totalSpots = Number(payload.totalSpots);
  const occupiedSpots = Number(payload.occupiedSpots);
  const turnoverRate = totalSpots > 0 ? Number((occupiedSpots / totalSpots).toFixed(2)) : 0;

  const snapshot = await models.ParkingSnapshot.create({
    deviceId: payload.deviceId,
    totalSpots,
    occupiedSpots,
    turnoverRate,
    vehiclePlate: payload.vehiclePlate || null,
    feeStatus: payload.feeStatus || "paid",
    capturedAt: payload.capturedAt || new Date()
  });

  const alerts = [];
  if (occupiedSpots > totalSpots) {
    alerts.push({ type: "data_inconsistency", detail: "occupied spots exceed total capacity" });
  }
  if (payload.vehiclePlate && !payload.vehiclePlate.match(/^[A-Z0-9-]+$/i)) {
    alerts.push({ type: "unlicensed_vehicle", detail: "vehicle plate format failed validation" });
  }
  if (payload.feeStatus === "unpaid" && Number(payload.parkingMinutes || 0) > 30) {
    alerts.push({ type: "overtime_unpaid", detail: "vehicle exceeded 30 minute grace period without payment" });
  }

  const created = [];
  for (const alert of alerts) {
    created.push(await models.AlertTicket.create({
      ParkingSnapshotId: snapshot.id,
      type: alert.type,
      detail: alert.detail,
      status: "open"
    }));
  }

  return {
    snapshot: {
      id: snapshot.id,
      turnoverRate: snapshot.turnoverRate
    },
    alerts: created.map((alert) => ({
      id: alert.id,
      type: alert.type,
      detail: alert.detail
    }))
  };
}
