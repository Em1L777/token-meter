chrome.action.onClicked.addListener(async () => {
  const dashboardUrl = chrome.runtime.getURL('src/pages/dashboard/index.html');
  const existingTabs = await chrome.tabs.query({ url: dashboardUrl });

  if (existingTabs.length > 0 && existingTabs[0].id !== undefined) {
    await chrome.tabs.update(existingTabs[0].id, { active: true });
    return;
  }

  await chrome.tabs.create({ url: dashboardUrl });
});