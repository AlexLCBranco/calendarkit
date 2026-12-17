// CK-103: the header's picture copy ("Copy picture", test id copy-view) is a line of the Share menu: open the menu and
// return the line. A build from before CK-103 (slate-same's reference) has the old Copy button: returned as it is.

import type { Locator, Page } from '@playwright/test';

export async function copyViewButton(page: Page): Promise<Locator> {
  const share = page.getByTestId('share-button');
  if ((await share.count()) && (await share.getAttribute('aria-expanded')) !== 'true') await share.click();
  return page.getByTestId('copy-view');
}
