import express from "express";
import { login } from "./services/auth.js";
import { searchContent } from "./services/search.js";
import { recommendContent } from "./services/recommendation.js";
import { recordSnapshot } from "./services/parking.js";

export function createRoutes(models) {
  const router = express.Router();

  router.get("/health", async (req, res) => {
    res.json({
      ok: true,
      app: "pet-medical-platform"
    });
  });

  router.post("/auth/login", async (req, res, next) => {
    try {
      const result = await login(models, req.body.username, req.body.password);
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  router.post("/pets", async (req, res, next) => {
    try {
      const owner = await models.PetOwner.create(req.body.owner);
      const pet = await models.Pet.create({
        ...req.body.pet,
        PetOwnerId: owner.id
      });
      res.status(201).json({ ownerId: owner.id, petId: pet.id });
    } catch (error) {
      next(error);
    }
  });

  router.get("/pets/:id", async (req, res, next) => {
    try {
      const pet = await models.Pet.findByPk(req.params.id, { include: models.PetOwner });
      if (!pet) return res.status(404).json({ error: "pet not found" });
      res.json({
        id: pet.id,
        name: pet.name,
        species: pet.species,
        owner: pet.PetOwner ? { id: pet.PetOwner.id, name: pet.PetOwner.name } : null
      });
    } catch (error) {
      next(error);
    }
  });

  router.post("/search", async (req, res, next) => {
    try {
      const result = await searchContent(models, req.body.q || "", req.body);
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  router.get("/recommendations", async (req, res, next) => {
    try {
      const result = await recommendContent(models, {
        subjectId: String(req.query.subjectId || "guest"),
        channel: String(req.query.channel || "feed")
      });
      res.json({ items: result });
    } catch (error) {
      next(error);
    }
  });

  router.post("/parking/snapshots", async (req, res, next) => {
    try {
      const result = await recordSnapshot(models, req.body);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.get("/metrics", async (req, res) => {
    const stats = await models.sequelize.query("SELECT 1 AS latency, 0 AS cpu, 0 AS memory, 0 AS errorRate");
    res.json({
      latencyMs: stats[0][0].latency,
      cpu: stats[0][0].cpu,
      memory: stats[0][0].memory,
      errorRate: stats[0][0].errorRate
    });
  });

  router.get("/audit-logs", async (req, res) => {
    const logs = await models.AuditLog.findAll({ order: [["createdAt", "DESC"]], limit: 50 });
    res.json({
      items: logs.map((item) => ({
        id: item.id,
        requestId: item.requestId,
        action: item.action,
        resource: item.resource,
        statusCode: item.statusCode
      }))
    });
  });

  router.put("/config/reranking", async (req, res, next) => {
    try {
      const last = await models.ConfigChange.findOne({
        where: { key: "reranking" },
        order: [["version", "DESC"]]
      });
      const version = (last?.version || 0) + 1;
      const change = await models.ConfigChange.create({
        key: "reranking",
        version,
        value: JSON.stringify(req.body)
      });
      res.json({ id: change.id, version: change.version });
    } catch (error) {
      next(error);
    }
  });

  router.post("/config/reranking/:version/rollback", async (req, res, next) => {
    try {
      const current = await models.ConfigChange.findOne({
        where: { key: "reranking", version: Number(req.params.version) }
      });
      if (!current) return res.status(404).json({ error: "version not found" });
      const latest = await models.ConfigChange.findOne({
        where: { key: "reranking" },
        order: [["version", "DESC"]]
      });
      const rollback = await models.ConfigChange.create({
        key: "reranking",
        version: (latest?.version || 0) + 1,
        value: current.value,
        rollbackOf: current.version
      });
      res.json({ id: rollback.id, version: rollback.version, rollbackOf: rollback.rollbackOf });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
