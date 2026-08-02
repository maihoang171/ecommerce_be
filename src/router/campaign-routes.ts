import express from "express";
import { findCampaignListController } from "../features/campaign/controllers/campaign-controllers";

const campaignRouter = express.Router();

campaignRouter.get("", findCampaignListController);

export default campaignRouter;
