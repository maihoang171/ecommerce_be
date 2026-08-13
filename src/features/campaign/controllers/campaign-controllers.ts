import type {
  Request,
  Response,
  NextFunction,
} from "express-serve-static-core";
import { findCampaignListService } from "../services/campaign-services";
import { sendSuccess } from "../../../utils/response-utils";
import { CAMPAIGN_MESSAGE } from "../constants/campaign";

export const findCampaignListController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const campaignList = await findCampaignListService();

    sendSuccess({res,data: campaignList, message: CAMPAIGN_MESSAGE.SUCCESS_GET_CAMPAIGN_LIST});
  } catch (error) {
    next(error);
  }
};
