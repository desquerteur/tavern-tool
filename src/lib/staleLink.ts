// The fields that tie a sheet to one campaign: the link, a pending DM approval (edit or level up)
// and the Land rest release. Detaching a stale or orphaned sheet clears exactly these.
export const STALE_LINK_FIELDS = ["campaignId", "landRestCampaign", "pendingLevelUp", "pendingEdit"] as const;