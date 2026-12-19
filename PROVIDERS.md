# Provider research and implementation report

Reviewed: 2026-12-20. This report separates code implementation, public metadata checks and authenticated inference. No provider account credential was supplied; no paid or free inference was generated during development. Unknown means the official information/account state was not established, not that access is permitted.

## Status vocabulary

- **Implemented**: request adapter is present; not proof of an account entitlement.
- **Tested Successfully**: only the specific test named (e.g. public model catalog) passed. No provider inference currently has this status.
- **Requires User Credentials**: paste your own key or approve the official OAuth flow, then test in UI.
- **Requires Provider Approval**: external app/account approval or setup is necessary.
- **Unsupported**: capability is not supported by this adapter/protocol.
- **Unverified**: not established from readable current official material or an account-level test.

## Evidence and free-cost policy

Public metadata was fetched successfully: OpenRouter 479 (15 verified zero-price free variants), Vercel 549, Pollinations 309, Kilo 474 catalog entries at the time of this run. These are changing catalogs, not account-entitled model counts. All authenticated generation remains **Requires User Credentials**.

Free Only permits documented Z.AI zero-price models, live zero-price OpenRouter free variants, Kilo :free and local Ollama models. It blocks every other provider until zero-charge execution can be established. A free credit grant/Neuron allocation is different from zero-priced inference. Do not mark an account free by checking a box. No cost estimates or invented quota counters are shown.

Commercial and Iran eligibility are not established by a successful HTTP request. Where a current supported-regions list explicitly excludes Iran this is stated below; otherwise availability remains Unverified. No private APIs, cookies, browser-session tokens, scraping of account pages or country-bypass mechanisms are used.

## OpenRouter

- **Official Website**: https://openrouter.ai
- **Registration URL**: https://openrouter.ai (official signup entry)
- **API Key URL**: https://openrouter.ai/settings/keys
- **API Base URL**: https://openrouter.ai/api/v1
- **Authentication Method**: Bearer API key over HTTPS.
- **OAuth Support**: Implemented: official PKCE; localhost callback; no app secret required.
- **Free Tier**: Zero-price models; free variants have account-dependent daily limits.
- **Daily Free Quota**: Free variants: 50 requests/day without qualifying purchased credits; higher purchased-credit tier can allow 1,000/day. Not a remaining-balance reading.
- **Monthly Free Quota**: No fixed monthly token grant established.
- **Available Free Models**: Live zero-price :free variants; API metadata is authoritative at discovery time.
- **Credit Card Required**: No for zero-price free variants.
- **Phone Number Required**: Unverified; provider may require account verification.
- **Iran Availability**: Unverified. Confirm official account/service-region eligibility; network reachability alone is not authorization.
- **Commercial Usage Restrictions**: Underlying model licenses, provider terms, privacy and routing rules still apply. Free rate limits are unsuitable as a production capacity guarantee.
- **Usage API Support**: Implemented GET /key; key usage/limit/limit_remaining are key scope, not necessarily wallet balance. Optional GET /generation?id=... for reported cost.
- **Remaining Quota Support**: Only explicitly returned provider values. Missing fields are N/A; local session counts are never treated as remaining account quota.
- **Implementation Status**: Implemented; Requires User Credentials; authenticated generation Unverified.
- **Official Documentation Sources**:
  - https://openrouter.ai/docs/guides/overview/auth/oauth
  - https://openrouter.ai/collections/free-models/
  - https://openrouter.ai/docs/api-reference/limits

## Z.AI

- **Official Website**: https://z.ai
- **Registration URL**: https://z.ai/manage-apikey/apikey-list
- **API Key URL**: https://z.ai/manage-apikey/apikey-list
- **API Base URL**: https://api.z.ai/api/paas/v4
- **Authentication Method**: Bearer API key over HTTPS.
- **OAuth Support**: No documented delegated inference OAuth implemented; API key only. Unverified for any restricted partner program.
- **Free Tier**: GLM-4.5-Flash, GLM-4.7-Flash, GLM-4.6V-Flash documented zero price.
- **Daily Free Quota**: Unknown / account-dependent; not fabricated.
- **Monthly Free Quota**: Unknown / no verified recurring amount.
- **Available Free Models**: Static documented text/vision catalog with pricing; zero-price models: glm-4.7-flash, glm-4.5-flash, glm-4.6v-flash. No account-entitlement discovery is claimed.
- **Credit Card Required**: No charge for documented free models; account verification is Unverified.
- **Phone Number Required**: Unverified; provider may require account verification.
- **Iran Availability**: Unverified. Confirm official account/service-region eligibility; network reachability alone is not authorization.
- **Commercial Usage Restrictions**: Model/API terms must be reviewed for نشران; no commercial exemption inferred from zero price.
- **Usage API Support**: No documented public balance API implemented. Response usage is read; remaining balance N/A.
- **Remaining Quota Support**: Only explicitly returned provider values. Missing fields are N/A; local session counts are never treated as remaining account quota.
- **Implementation Status**: Implemented; Requires User Credentials; authenticated generation Unverified.
- **Official Documentation Sources**:
  - https://docs.z.ai/api-reference/introduction
  - https://docs.z.ai/guides/overview/pricing

## Cloudflare Workers AI

- **Official Website**: https://ai.cloudflare.com
- **Registration URL**: https://dash.cloudflare.com/profile/api-tokens
- **API Key URL**: https://dash.cloudflare.com/profile/api-tokens
- **API Base URL**: https://api.cloudflare.com/client/v4
- **Authentication Method**: Bearer API key over HTTPS.
- **OAuth Support**: No documented delegated inference OAuth implemented; API key only. Unverified for any restricted partner program.
- **Free Tier**: 10,000 Neurons/day allocation; paid accounts can incur overage.
- **Daily Free Quota**: 10,000 Neurons/day allocation; model costs differ. Reset 00:00 UTC. Some models require paid billing.
- **Monthly Free Quota**: Unknown / no verified recurring amount.
- **Available Free Models**: Allocation-backed models are not zero-price models. Free Only blocks all because this token does not verify account billing/overage status.
- **Credit Card Required**: Workers Free needs no paid plan; paid-only models and overage require paid billing.
- **Phone Number Required**: Unverified; provider may require account verification.
- **Iran Availability**: Unverified. Confirm official account/service-region eligibility; network reachability alone is not authorization.
- **Commercial Usage Restrictions**: Workers terms and individual model licenses apply; paid plan can charge beyond allocation.
- **Usage API Support**: Per-response usage; account Neuron usage in dashboard. No GraphQL/account analytics query implemented; remaining daily Neurons N/A.
- **Remaining Quota Support**: Only explicitly returned provider values. Missing fields are N/A; local session counts are never treated as remaining account quota.
- **Implementation Status**: Implemented; Requires User Credentials; authenticated generation Unverified.
- **Official Documentation Sources**:
  - https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/
  - https://developers.cloudflare.com/workers-ai/get-started/rest-api/
  - https://developers.cloudflare.com/workers-ai/platform/pricing/
  - https://developers.cloudflare.com/workers-ai/platform/limits/
  - https://developers.cloudflare.com/api/ai/models/methods/list/

## Groq

- **Official Website**: https://groq.com
- **Registration URL**: https://console.groq.com/keys
- **API Key URL**: https://console.groq.com/keys
- **API Base URL**: https://api.groq.com/openai/v1
- **Authentication Method**: Bearer API key over HTTPS.
- **OAuth Support**: No documented delegated inference OAuth implemented; API key only. Unverified for any restricted partner program.
- **Free Tier**: Free developer plan; model/account limits in console and response headers.
- **Daily Free Quota**: Per-model/account limits. Response x-ratelimit-limit-requests is RPD, not RPM.
- **Monthly Free Quota**: Unknown / no verified recurring amount.
- **Available Free Models**: Free-plan eligible models from /models; availability is account dependent. Not marked zero-price because billing plan cannot be verified.
- **Credit Card Required**: Unverified; depends on account, region and plan.
- **Phone Number Required**: Unverified; provider may require account verification.
- **Iran Availability**: Unverified. Confirm official account/service-region eligibility; network reachability alone is not authorization.
- **Commercial Usage Restrictions**: Review Groq policies and model terms. Free developer availability is not a production SLA.
- **Usage API Support**: Response body and rate headers. Requests headers are daily; tokens headers are per minute. Account billing balance API not implemented.
- **Remaining Quota Support**: Only explicitly returned provider values. Missing fields are N/A; local session counts are never treated as remaining account quota.
- **Implementation Status**: Implemented; Requires User Credentials; authenticated generation Unverified.
- **Official Documentation Sources**:
  - https://console.groq.com/docs/openai
  - https://console.groq.com/docs/rate-limits
  - https://console.groq.com/docs/models

## Google Gemini Developer API

- **Official Website**: https://ai.google.dev
- **Registration URL**: https://aistudio.google.com/apikey
- **API Key URL**: https://aistudio.google.com/apikey
- **API Base URL**: https://generativelanguage.googleapis.com/v1beta
- **Authentication Method**: Bearer API key over HTTPS.
- **OAuth Support**: Implemented: Google OAuth web-client code flow + PKCE, client ID/secret, enabled Generative Language API, Project ID, consent/test users and exact redirect URI required.
- **Free Tier**: Selected models have a free tier. Billing-enabled projects can charge.
- **Daily Free Quota**: Project/model/tier-specific RPM/TPM/RPD; no universal current numeric grant is assumed.
- **Monthly Free Quota**: Unknown / no verified recurring amount.
- **Available Free Models**: Live models.list with generateContent support; free-tier eligibility requires the current pricing page and project billing state.
- **Credit Card Required**: Free tier does not require enabling paid billing; identity/account checks may apply.
- **Phone Number Required**: Unverified; provider may require account verification.
- **Iran Availability**: Unsupported: Iran is absent from the official available-regions list.
- **Commercial Usage Restrictions**: Review Gemini API terms, regional constraints and free-tier data handling before sending commercial/customer data.
- **Usage API Support**: usageMetadata from generation. Account remaining free quota/billing not exposed by this adapter; use AI Studio/Cloud Console.
- **Remaining Quota Support**: Only explicitly returned provider values. Missing fields are N/A; local session counts are never treated as remaining account quota.
- **Implementation Status**: Implemented; Requires User Credentials; authenticated generation Unverified.
- **Official Documentation Sources**:
  - https://ai.google.dev/api/models
  - https://ai.google.dev/gemini-api/docs/oauth
  - https://ai.google.dev/gemini-api/docs/pricing
  - https://ai.google.dev/gemini-api/docs/available-regions

## ModelScope

- **Official Website**: https://modelscope.cn
- **Registration URL**: https://modelscope.cn/my/myaccesstoken
- **API Key URL**: https://modelscope.cn/my/myaccesstoken
- **API Base URL**: https://api-inference.modelscope.cn/v1
- **Authentication Method**: Bearer API key over HTTPS.
- **OAuth Support**: No documented delegated inference OAuth implemented; API key only. Unverified for any restricted partner program.
- **Free Tier**: Account-specific free inference allocation; current eligibility unverified.
- **Daily Free Quota**: Unverified: documentation is client-rendered. Historical 2,000/day claims are not treated as a current universal limit.
- **Monthly Free Quota**: Unknown / no verified recurring amount.
- **Available Free Models**: Live /models request implemented. No unverified static model list is silently substituted on error.
- **Credit Card Required**: Unverified; depends on account, region and plan.
- **Phone Number Required**: Unverified; account linking/verification can be required.
- **Iran Availability**: Unverified. Confirm official account/service-region eligibility; network reachability alone is not authorization.
- **Commercial Usage Restrictions**: API inference and model licenses require separate review. A community free allocation is not proof of permission for commercial redistribution.
- **Usage API Support**: Per-response body/headers implemented; public account balance API not verified/implemented.
- **Remaining Quota Support**: Only explicitly returned provider values. Missing fields are N/A; local session counts are never treated as remaining account quota.
- **Implementation Status**: Implemented; Requires User Credentials; authenticated generation Unverified.
- **Official Documentation Sources**:
  - https://modelscope.cn/docs/model-service/API-Inference/intro
  - https://modelscope.cn/docs/model-service/API-Inference/limits

## SambaNova

- **Official Website**: https://sambanova.ai
- **Registration URL**: https://cloud.sambanova.ai/apis
- **API Key URL**: https://cloud.sambanova.ai/apis
- **API Base URL**: https://api.sambanova.ai/v1
- **Authentication Method**: Bearer API key over HTTPS.
- **OAuth Support**: No documented delegated inference OAuth implemented; API key only. Unverified for any restricted partner program.
- **Free Tier**: Trial/developer credits; renewal and current quotas unverified.
- **Daily Free Quota**: Unknown / account-dependent; not fabricated.
- **Monthly Free Quota**: Unknown / no verified recurring amount.
- **Available Free Models**: GET /models implemented; current account/model access requires credentials.
- **Credit Card Required**: Unverified; depends on account, region and plan.
- **Phone Number Required**: Unverified; provider may require account verification.
- **Iran Availability**: Unverified. Confirm official account/service-region eligibility; network reachability alone is not authorization.
- **Commercial Usage Restrictions**: Developer/trial and production terms can differ; recurring commercial free access Unverified.
- **Usage API Support**: Per-response body/headers implemented; public account balance API not verified/implemented.
- **Remaining Quota Support**: Only explicitly returned provider values. Missing fields are N/A; local session counts are never treated as remaining account quota.
- **Implementation Status**: Implemented; Requires User Credentials; authenticated generation Unverified.
- **Official Documentation Sources**:
  - https://docs.sambanova.ai/docs/en/get-started/overview
  - https://docs.sambanova.ai/docs/en/get-started/quickstart

## Vercel AI Gateway

- **Official Website**: https://vercel.com/ai-gateway
- **Registration URL**: https://vercel.com/dashboard/ai-gateway
- **API Key URL**: https://vercel.com/dashboard/ai-gateway
- **API Base URL**: https://ai-gateway.vercel.sh/v1
- **Authentication Method**: Bearer API key over HTTPS.
- **OAuth Support**: Vercel OIDC is deployment/workload authentication, not an implemented personal-account OAuth grant in this local PoC. API key supported.
- **Free Tier**: Eligible free tier $5/month; paid model prices consume credits.
- **Daily Free Quota**: Unknown / account-dependent; not fabricated.
- **Monthly Free Quota**: $5/month on eligible free tier; model eligibility restrictions apply. Buying credits transitions the account to paid tier and monthly free grant no longer applies.
- **Available Free Models**: Live /models catalog. Paid model prices consume free credits; they are not zero-price inference.
- **Credit Card Required**: Unverified; depends on account, region and plan.
- **Phone Number Required**: Unverified; provider may require account verification.
- **Iran Availability**: Unverified. Confirm official account/service-region eligibility; network reachability alone is not authorization.
- **Commercial Usage Restrictions**: Vercel AI Product Terms and underlying provider terms apply. Review account-side BYOK fallback settings; no BYOK keys are sent by this application.
- **Usage API Support**: Implemented GET /credits and manual GET /generation. /report is deliberately not called: it can be paid/restricted. Metadata snapshots are separate from local counters.
- **Remaining Quota Support**: Only explicitly returned provider values. Missing fields are N/A; local session counts are never treated as remaining account quota.
- **Implementation Status**: Implemented; Requires User Credentials; authenticated generation Unverified.
- **Official Documentation Sources**:
  - https://vercel.com/docs/ai-gateway/pricing
  - https://vercel.com/docs/ai-gateway/sdks-and-apis/rest-api
  - https://vercel.com/docs/ai-gateway/authentication-and-byok/byok

## Puter.js

- **Official Website**: https://puter.com
- **Registration URL**: https://docs.puter.com
- **API Key URL**: https://docs.puter.com
- **API Base URL**: Official browser SDK / user supplied
- **Authentication Method**: Official browser SDK signIn; no API key extraction.
- **OAuth Support**: Implemented official Puter sign-in popup via SDK.
- **Free Tier**: User-pays account; free allowance does not prove a request is free.
- **Daily Free Quota**: Unknown / account-dependent; not fabricated.
- **Monthly Free Quota**: Unknown / no verified recurring amount.
- **Available Free Models**: Official SDK ai.listModels. Catalog access is not a promise of account quota.
- **Credit Card Required**: Unverified; depends on account, region and plan.
- **Phone Number Required**: Unverified; provider may require account verification.
- **Iran Availability**: Unverified. Confirm official account/service-region eligibility; network reachability alone is not authorization.
- **Commercial Usage Restrictions**: User-pays means users fund their own usage. Free allowance is not unlimited free commercial inference; review Puter and underlying model terms.
- **Usage API Support**: SDK usage fields when returned. HTTP status/headers and account remaining balance are N/A in this adapter. No private HTTP API is called.
- **Remaining Quota Support**: Only explicitly returned provider values. Missing fields are N/A; local session counts are never treated as remaining account quota.
- **Implementation Status**: Implemented; Requires User Credentials; authenticated generation Unverified.
- **Official Documentation Sources**:
  - https://docs.puter.com/AI/chat/
  - https://docs.puter.com/AI/listModels/
  - https://docs.puter.com/Auth/signIn/
  - https://docs.puter.com/user-pays-model/

## Pollinations AI

- **Official Website**: https://pollinations.ai
- **Registration URL**: https://enter.pollinations.ai
- **API Key URL**: https://enter.pollinations.ai
- **API Base URL**: https://gen.pollinations.ai
- **Authentication Method**: Bearer API key over HTTPS.
- **OAuth Support**: Implemented official OAuth authorization-code PKCE. Optional publishable App Key; localhost redirect supported. Requests usage scope, text models, one-day lifetime and $1 budget suggestion (user can edit). No refresh token.
- **Free Tier**: Account Pollen allowance; pricing and renewal depend on account.
- **Daily Free Quota**: Unknown / account-dependent; not fabricated.
- **Monthly Free Quota**: Unknown / no verified recurring amount.
- **Available Free Models**: Live /text/models; zero price and account/Quest eligibility are not inferred. Free Only blocks pending a complete zero-surcharge entitlement check.
- **Credit Card Required**: Unverified; depends on account, region and plan.
- **Phone Number Required**: Unverified; provider may require account verification.
- **Iran Availability**: Unverified. Confirm official account/service-region eligibility; network reachability alone is not authorization.
- **Commercial Usage Restrictions**: User-pays account budget is not a hard guaranteed zero-cost cap; final charges can exceed estimates. Review model and service terms.
- **Usage API Support**: Implemented GET /account/balance. A budgeted key balance can mean key budget rather than wallet. accountBalance requires account:usage. Inspect raw fields and scope.
- **Remaining Quota Support**: Only explicitly returned provider values. Missing fields are N/A; local session counts are never treated as remaining account quota.
- **Implementation Status**: Implemented; Requires User Credentials; authenticated generation Unverified.
- **Official Documentation Sources**:
  - https://gen.pollinations.ai/docs/tag/pollinations-pay
  - https://gen.pollinations.ai/docs/tag/text
  - https://gen.pollinations.ai/docs/tag/models
  - https://gen.pollinations.ai/docs

## SiliconFlow

- **Official Website**: https://siliconflow.com
- **Registration URL**: https://cloud.siliconflow.com/account/ak
- **API Key URL**: https://cloud.siliconflow.com/account/ak
- **API Base URL**: https://api.siliconflow.com/v1
- **Authentication Method**: Bearer API key over HTTPS.
- **OAuth Support**: No documented delegated inference OAuth implemented; API key only. Unverified for any restricted partner program.
- **Free Tier**: Free models/promotions depend on region and account; not inferred from model size.
- **Daily Free Quota**: Unknown / account-dependent; not fabricated.
- **Monthly Free Quota**: Unknown / no verified recurring amount.
- **Available Free Models**: Live /models?sub_type=chat. International .com endpoint; .cn regional service is distinct and not silently substituted.
- **Credit Card Required**: Unverified; depends on account, region and plan.
- **Phone Number Required**: Unverified; provider may require account verification.
- **Iran Availability**: Unverified. Confirm official account/service-region eligibility; network reachability alone is not authorization.
- **Commercial Usage Restrictions**: Review account-region terms and model licenses. Small parameter count is not evidence that a model is currently free.
- **Usage API Support**: Implemented /user/info; balance, chargeBalance and totalBalance shown as provider values. No universal renewal amount assumed.
- **Remaining Quota Support**: Only explicitly returned provider values. Missing fields are N/A; local session counts are never treated as remaining account quota.
- **Implementation Status**: Implemented; Requires User Credentials; authenticated generation Unverified.
- **Official Documentation Sources**:
  - https://docs.siliconflow.com/en/api-reference/models/get-model-list
  - https://docs.siliconflow.com/en/api-reference/userinfo/get-user-info
  - https://docs.siliconflow.com/en/userguide/introduction

## Kilo Gateway

- **Official Website**: https://kilo.ai
- **Registration URL**: https://app.kilo.ai
- **API Key URL**: https://app.kilo.ai
- **API Base URL**: https://ai-gateway.kilo.ai/api/v1
- **Authentication Method**: Bearer API key over HTTPS.
- **OAuth Support**: Implemented PKCE code flow. Requires public HTTPS Client ID Metadata Document URL (or provider-assigned integration); no local-only metadata hosting. Self-service docs say no app review required.
- **Free Tier**: Free models tagged :free; account and anonymous limits apply.
- **Daily Free Quota**: Unknown / account-dependent; not fabricated.
- **Monthly Free Quota**: Unknown / no verified recurring amount.
- **Available Free Models**: Live :free models. Official docs state these have zero Kilo inference charge; shared account/IP limits apply.
- **Credit Card Required**: Unverified; depends on account, region and plan.
- **Phone Number Required**: Unverified; provider may require account verification.
- **Iran Availability**: Unverified. Confirm official account/service-region eligibility; network reachability alone is not authorization.
- **Commercial Usage Restrictions**: Some free models require data collection; provider/model terms and organization access policies apply. BYOK cost=0 on Kilo does not mean upstream cost=0.
- **Usage API Support**: Body usage, including cost_microdollars converted to USD when supplied; /profile for OAuth profile-read token. Standard key may not have profile access.
- **Remaining Quota Support**: Only explicitly returned provider values. Missing fields are N/A; local session counts are never treated as remaining account quota.
- **Implementation Status**: Implemented; Requires User Credentials; authenticated generation Unverified.
- **Official Documentation Sources**:
  - https://kilo.ai/docs/gateway/authentication
  - https://kilo.ai/docs/gateway/oauth
  - https://kilo.ai/docs/gateway/usage-and-billing

## NVIDIA NIM

- **Official Website**: https://build.nvidia.com
- **Registration URL**: https://build.nvidia.com
- **API Key URL**: https://build.nvidia.com
- **API Base URL**: https://integrate.api.nvidia.com/v1
- **Authentication Method**: Bearer API key over HTTPS.
- **OAuth Support**: No documented delegated inference OAuth implemented; API key only. Unverified for any restricted partner program.
- **Free Tier**: Hosted evaluation access; no guaranteed recurring commercial free tier.
- **Daily Free Quota**: Unknown / account-dependent; not fabricated.
- **Monthly Free Quota**: Unknown / no verified recurring amount.
- **Available Free Models**: Hosted NIM /models discovery and /chat/completions. This is hosted evaluation, not an installed NIM deployment.
- **Credit Card Required**: Unverified; depends on account, region and plan.
- **Phone Number Required**: Unverified; provider may require account verification.
- **Iran Availability**: Unverified. Confirm official account/service-region eligibility; network reachability alone is not authorization.
- **Commercial Usage Restrictions**: Hosted evaluation access is not a blanket production/commercial license. Review NVIDIA API Catalog terms, model licenses and AI Enterprise entitlements.
- **Usage API Support**: Per-response body/headers implemented; public account balance API not verified/implemented.
- **Remaining Quota Support**: Only explicitly returned provider values. Missing fields are N/A; local session counts are never treated as remaining account quota.
- **Implementation Status**: Implemented; Requires User Credentials; authenticated generation Unverified.
- **Official Documentation Sources**:
  - https://docs.api.nvidia.com/nim/reference/llm-apis
  - https://docs.api.nvidia.com/nim/docs/product

## OpenAI

- **Official Website**: https://openai.com
- **Registration URL**: https://platform.openai.com/api-keys
- **API Key URL**: https://platform.openai.com/api-keys
- **API Base URL**: https://api.openai.com/v1
- **Authentication Method**: Bearer API key over HTTPS.
- **OAuth Support**: No public ChatGPT subscription OAuth-to-general-inference flow implemented. Official API keys used; consumer sessions are never extracted.
- **Free Tier**: Paid API; ChatGPT subscription does not include API credits.
- **Daily Free Quota**: Unknown / account-dependent; not fabricated.
- **Monthly Free Quota**: Unknown / no verified recurring amount.
- **Available Free Models**: Live /models includes models that may not support chat/completions. Select a chat-compatible ID; no automatic endpoint/model fallback.
- **Credit Card Required**: Unverified; depends on account, region and plan.
- **Phone Number Required**: Unverified; provider may require account verification.
- **Iran Availability**: Unsupported: Iran is absent from official API supported countries.
- **Commercial Usage Restrictions**: API service terms and policies apply. ChatGPT plan is separate; eligible promotional API grants require explicit provider eligibility/claiming and are never assumed.
- **Usage API Support**: Optional separate Admin Usage API Key: /organization/usage/completions from start of current UTC day. Not wallet balance. Standard key: response usage, headers and N/A account balance.
- **Remaining Quota Support**: Only explicitly returned provider values. Missing fields are N/A; local session counts are never treated as remaining account quota.
- **Implementation Status**: Implemented; Requires User Credentials; authenticated generation Unverified.
- **Official Documentation Sources**:
  - https://developers.openai.com/api/reference/overview
  - https://platform.openai.com/docs/api-reference/usage
  - https://developers.openai.com/api/docs/supported-countries

## Anthropic Claude

- **Official Website**: https://anthropic.com
- **Registration URL**: https://platform.claude.com/settings/keys
- **API Key URL**: https://platform.claude.com/settings/keys
- **API Base URL**: https://api.anthropic.com/v1
- **Authentication Method**: x-api-key + anthropic-version: 2023-06-01 for Messages API.
- **OAuth Support**: Requires Provider Approval/setup for official Platform OAuth/Linked billing; not a free personal Claude subscription inference token. Not implemented in this PoC (see prerequisites below).
- **Free Tier**: Paid API; Claude subscription is separate from API billing.
- **Daily Free Quota**: Unknown / account-dependent; not fabricated.
- **Monthly Free Quota**: Unknown / no verified recurring amount.
- **Available Free Models**: Live paginated /models; native Messages API for inference.
- **Credit Card Required**: Unverified; depends on account, region and plan.
- **Phone Number Required**: Unverified; provider may require account verification.
- **Iran Availability**: Unsupported under the official supported-regions policy.
- **Commercial Usage Restrictions**: Commercial terms, supported-regions and beta/Linked Billing terms apply. Consumer Claude login is not permission to spend its subscription in arbitrary apps.
- **Usage API Support**: Optional Admin Usage API Key: current analytics/usage endpoint, version 2026-10-21 + analytics beta header. Response usage/cache counts and rate headers otherwise. Remaining wallet N/A.
- **Remaining Quota Support**: Only explicitly returned provider values. Missing fields are N/A; local session counts are never treated as remaining account quota.
- **Implementation Status**: Implemented; Requires User Credentials; authenticated generation Unverified.
- **Official Documentation Sources**:
  - https://platform.claude.com/docs/en/api/messages
  - https://platform.claude.com/docs/en/api/beta/organization/analytics/usage/list
  - https://platform.claude.com/docs/en/manage-claude/oauth-apps/overview
  - https://www.anthropic.com/legal/supported-regions

## DeepSeek

- **Official Website**: https://deepseek.com
- **Registration URL**: https://platform.deepseek.com/api_keys
- **API Key URL**: https://platform.deepseek.com/api_keys
- **API Base URL**: https://api.deepseek.com
- **Authentication Method**: Bearer API key over HTTPS.
- **OAuth Support**: No documented delegated inference OAuth implemented; API key only. Unverified for any restricted partner program.
- **Free Tier**: Paid API; website chat free access is separate.
- **Daily Free Quota**: Unknown / account-dependent; not fabricated.
- **Monthly Free Quota**: Unknown / no verified recurring amount.
- **Available Free Models**: Live /models; consumer website free chat is separate from developer API pricing.
- **Credit Card Required**: Unverified; depends on account, region and plan.
- **Phone Number Required**: Unverified; provider may require account verification.
- **Iran Availability**: Unverified. Confirm official account/service-region eligibility; network reachability alone is not authorization.
- **Commercial Usage Restrictions**: Developer API terms/model restrictions apply; consumer free access does not imply a renewable API grant.
- **Usage API Support**: Implemented /user/balance; preserve currency and granted/topped-up balances instead of summing currencies.
- **Remaining Quota Support**: Only explicitly returned provider values. Missing fields are N/A; local session counts are never treated as remaining account quota.
- **Implementation Status**: Implemented; Requires User Credentials; authenticated generation Unverified.
- **Official Documentation Sources**:
  - https://api-docs.deepseek.com
  - https://api-docs.deepseek.com/api/get-user-balance/

## Mistral

- **Official Website**: https://mistral.ai
- **Registration URL**: https://console.mistral.ai/api-keys
- **API Key URL**: https://console.mistral.ai/api-keys
- **API Base URL**: https://api.mistral.ai/v1
- **Authentication Method**: Bearer API key over HTTPS.
- **OAuth Support**: No documented delegated inference OAuth implemented; API key only. Unverified for any restricted partner program.
- **Free Tier**: Experiment/free plan has restrictions; commercial eligibility requires checking terms.
- **Daily Free Quota**: Unknown / account-dependent; not fabricated.
- **Monthly Free Quota**: Unknown / no verified recurring amount.
- **Available Free Models**: Live /models capabilities where present; free/experiment account eligibility is not inferred.
- **Credit Card Required**: Unverified; depends on account, region and plan.
- **Phone Number Required**: Unverified; provider may require account verification.
- **Iran Availability**: Unverified. Confirm official account/service-region eligibility; network reachability alone is not authorization.
- **Commercial Usage Restrictions**: Check current Experiment/production terms; do not assume an experimental allowance permits نشران production traffic.
- **Usage API Support**: Optional Admin Usage API Key: GET /admin/usage, official organization billing period/currency. Standard inference key: response usage only.
- **Remaining Quota Support**: Only explicitly returned provider values. Missing fields are N/A; local session counts are never treated as remaining account quota.
- **Implementation Status**: Implemented; Requires User Credentials; authenticated generation Unverified.
- **Official Documentation Sources**:
  - https://docs.mistral.ai/api/endpoint/models
  - https://docs.mistral.ai/admin/billing-usage/usage-limits
  - https://docs.mistral.ai/admin/admin-api/usage-metrics

## Ollama Local

- **Official Website**: https://ollama.com
- **Registration URL**: https://ollama.com/download
- **API Key URL**: https://ollama.com/download
- **API Base URL**: http://localhost:11434
- **Authentication Method**: Local native API, normally no API key. Loopback-only base URL enforced.
- **OAuth Support**: No documented delegated inference OAuth implemented; API key only. Unverified for any restricted partner program.
- **Free Tier**: Local installed models: no API charge; hardware/electricity and model licenses apply.
- **Daily Free Quota**: No hosted API quota for local inference.
- **Monthly Free Quota**: No hosted API quota for local inference.
- **Available Free Models**: Live /api/tags; cloud/remote models are blocked by Free Only. Model details missing from tags remain N/A.
- **Credit Card Required**: No for local runtime.
- **Phone Number Required**: No for local runtime.
- **Iran Availability**: Local operation has no hosted inference region requirement; downloads/model licenses and local hardware still matter.
- **Commercial Usage Restrictions**: Each downloaded model has its own license; local execution does not remove commercial restrictions.
- **Usage API Support**: Native prompt_eval_count/eval_count on final chunk. No hosted account wallet; elapsed local counters are separate. Token total is derived from reported counts.
- **Remaining Quota Support**: Only explicitly returned provider values. Missing fields are N/A; local session counts are never treated as remaining account quota.
- **Implementation Status**: Implemented; Requires running local Ollama and installed model; generation Unverified.
- **Official Documentation Sources**:
  - https://docs.ollama.com/api/tags
  - https://docs.ollama.com/api/chat
  - https://docs.ollama.com/api/usage

## Custom OpenAI-Compatible API

- **Official Website**: N/A (user supplied endpoint)
- **Registration URL**: N/A
- **API Key URL**: N/A
- **API Base URL**: Official browser SDK / user supplied
- **Authentication Method**: Optional Bearer API key; OpenAI-compatible /models and /chat/completions.
- **OAuth Support**: Unsupported generically: no standard OAuth contract for arbitrary OpenAI-compatible servers.
- **Free Tier**: Unknown; Free Only always blocks custom endpoints.
- **Daily Free Quota**: Unknown / account-dependent; not fabricated.
- **Monthly Free Quota**: Unknown / no verified recurring amount.
- **Available Free Models**: API catalog from your specified URL. Price metadata is untrusted for Free Only, so all custom inference is blocked in that mode.
- **Credit Card Required**: Unverified; depends on account, region and plan.
- **Phone Number Required**: Unverified; provider may require account verification.
- **Iran Availability**: Unverified. Confirm official account/service-region eligibility; network reachability alone is not authorization.
- **Commercial Usage Restrictions**: Entirely depends on the endpoint owner/model and your agreement.
- **Usage API Support**: OpenAI-shaped response usage and headers; provider-specific account APIs are unsupported.
- **Remaining Quota Support**: Only explicitly returned provider values. Missing fields are N/A; local session counts are never treated as remaining account quota.
- **Implementation Status**: Implemented; Requires User Credentials; authenticated generation Unverified.
- **Official Documentation Sources**:
  - https://developers.openai.com/api/reference/overview

## Cerebras

- **Official Website**: https://cerebras.ai
- **Registration URL**: https://cloud.cerebras.ai
- **API Key URL**: https://cloud.cerebras.ai
- **API Base URL**: https://api.cerebras.ai/v1
- **Authentication Method**: Bearer API key over HTTPS.
- **OAuth Support**: No documented delegated inference OAuth implemented; API key only. Unverified for any restricted partner program.
- **Free Tier**: Free developer tier subject to account/model limits; billing status unknown.
- **Daily Free Quota**: Organization/model-dependent request and token limits; no universal fixed allowance hardcoded.
- **Monthly Free Quota**: Unknown / no verified recurring amount.
- **Available Free Models**: Live /models. Free developer service is additional to the 19 requested providers; account/model limits vary.
- **Credit Card Required**: Unverified; depends on account, region and plan.
- **Phone Number Required**: Unverified; provider may require account verification.
- **Iran Availability**: Unverified. Confirm official account/service-region eligibility; network reachability alone is not authorization.
- **Commercial Usage Restrictions**: Review current Cerebras terms and model licenses before production; free developer plan is not a capacity/SLA commitment.
- **Usage API Support**: Body usage/rate headers. Optional Organization ID enables official cloud organization Prometheus metrics; dedicated endpoint metrics are not a remaining free balance.
- **Remaining Quota Support**: Only explicitly returned provider values. Missing fields are N/A; local session counts are never treated as remaining account quota.
- **Implementation Status**: Implemented; Requires User Credentials; authenticated generation Unverified.
- **Official Documentation Sources**:
  - https://inference-docs.cerebras.ai/api-reference/models/list-models
  - https://inference-docs.cerebras.ai/support/rate-limits
  - https://inference-docs.cerebras.ai/api-reference/metrics/retrieve-metrics

## OAuth setup details

### OpenRouter

Uses the official PKCE flow with a one-use verifier and callback state held in backend memory. Redirect is `http://localhost:3000/oauth/openrouter/callback` (or selected PORT). No cookie extraction or client secret. Disconnect deletes local key; provider-side revocation is done in OpenRouter settings.

### Google Gemini

Create/choose a Google Cloud project, enable Generative Language API, configure OAuth consent (app name, support email, developer contact, audience and test users), create a Web application OAuth client and register `http://localhost:3000/oauth/gemini/callback`. Enter Client ID, Client Secret and quota Project ID in UI. Uses the official cloud-platform scope for API access. Production/external rollout can require scope/brand verification, privacy policy, owned domain and provider review. No credentials JSON file is created. Access tokens expire; reconnect explicitly. Google login does not itself transfer consumer Gemini subscription credits.

### Kilo

Self-service client_id is a publicly hosted HTTPS metadata JSON URL, not a local file: `client_id`, `client_name`, `redirect_uris` (include `http://localhost:3000/oauth/kilo/callback`), `grant_types: ["authorization_code"]`, `response_types: ["code"]`, `token_endpoint_auth_method: "none"`. See the exact hosting and loopback rules in the official OAuth document. No self-service app review/client secret is required according to that document; an assigned partner ID has its own rules. Backend stores scoped access tokens only, discards rotating refresh tokens, and asks the user to reconnect after expiry. Disconnect is local; revoke the grant at the official consent-management page.

### Pollinations

Official authorization-code PKCE flow, no secret required. App Key is optional; when used, register the exact localhost callback `/oauth/pollinations/callback` on the App Key. The user approves scopes, budget, expiry and models on the provider consent screen. No token is stored in browser sessionStorage. Revoke issued keys at the provider dashboard; local Disconnect alone does not revoke them.

### Puter

Official SDK popup is triggered only by a user click. SDK runs in its own iframe with memory replacements for localStorage/sessionStorage and IndexedDB disabled before loading. Network admission permits one request per explicit inference operation to block SDK retry/replay/fallback; this intentionally makes some SDK flows fail instead of silently resending. Provider-hosted login may retain its own browser login state outside this application; this application does not read it. Full SDK account sign-in, storage behavior across browser versions and authenticated inference still require user testing.

### Anthropic Platform OAuth

The current official Platform OAuth supports sign-in and Linked billing. Sign-in alone grants identity, not inference. Linked billing needs a first-party API organization billed by Anthropic, organization Admin setup, registered app name and allowed redirect URI, accepted Linked Billing Beta terms, test users, Workload Identity Federation issuer/subject/audience rules, an operator service account and default workspace. Publishing requires provider review. It bills the customer’s organization and is not a way to reuse a free consumer Claude subscription. This external organization/identity setup is outside the present local API-key PoC; **Requires Provider Approval/setup**, implementation **Unsupported** for this specific flow. Sources: https://platform.claude.com/docs/en/manage-claude/oauth-apps/linked-billing/set-up-your-app and https://platform.claude.com/docs/en/manage-claude/oauth-apps/sign-in-with-claude .

## Practical limitations

- Provider APIs can omit price, capability, quota or rate-reset fields; N/A is intentional. Model existence is not permission to use it.
- Account usage checks are explicit metadata requests. Snapshots carry a timestamp and can be stale. Admin reports may be paginated and delayed; no automatic billing pagination/report costs are triggered.
- Session cost totals include only directly reported USD costs. Missing costs remain N/A; zero is never substituted. Generation-cost lookups are shown separately and do not retroactively alter session sums.
- TTFT is measured from request start to first text delta only for actual streaming; non-streaming TTFT is N/A. Interrupting a stream can prevent final usage from arriving and does not guarantee billing cancellation.
- The application makes one inference HTTP request per click/selected comparison model, no automatic retry/fallback. Remote gateways may have account-side routing or BYOK fallback rules: disable those in provider settings when applicable. OpenRouter requests explicitly disallow provider fallback.
- Recurring free-tier alternatives researched: Cerebras added. Together AI was not added because its official support says signup free-credit promotions ended and a paid credit pack is required: https://support.together.ai/articles/7378830629-how-many-free-credits-do-i-get-when-i-sign-up .
