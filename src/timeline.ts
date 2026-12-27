const hide = (element: HTMLElement): void => {
  if (element.style.display !== 'none') element.style.display = 'none';
};

export const removeAds = (): void => {
  for (const label of document.querySelectorAll('li[data-index] [role="article"] a[id$="-social"]')) {
    if (label.textContent.trim() === 'Ad') {
      hide(label.closest<HTMLElement>('[role="article"]')!);
    }
  }

  for (const tweet of document.querySelectorAll('[data-testid="placementTracking"] [data-testid="tweet"]')) {
    const cell = tweet.closest<HTMLElement>('[data-testid="cellInnerDiv"]');
    if (cell) hide(cell);
  }
};

export const removeTrends = (): void => {
  for (const panel of document.querySelectorAll<HTMLElement>('aside section')) {
    const heading = panel.querySelector(':scope > div > section[aria-labelledby] > h2');
    if (heading?.textContent.trim() === 'Trending now') hide(panel);
  }

  const trending = document.querySelector<HTMLElement>('[aria-label="Timeline: Trending now"]');
  if (trending) hide(trending);

  for (const span of document.querySelectorAll('[data-testid="cellInnerDiv"] span')) {
    if (span.textContent.trim().toLowerCase() === 'trends for you') {
      hide(span.closest<HTMLElement>('[data-testid="cellInnerDiv"]')!);
    }
  }
};

const findTab = (list: Element, timeline: 'for-you' | 'following'): HTMLElement | undefined => {
  const pinned = list.querySelector<HTMLElement>(`[role="tab"][data-pinned-timeline="${timeline}"]`);
  if (pinned) return pinned;

  const name = timeline.replace('-', ' ');
  return Array.from(list.querySelectorAll<HTMLElement>('[role="tab"]:not([data-pinned-timeline])'))
    .find(tab => tab.textContent.trim().toLowerCase() === name);
};

export const updateHomeTabs = (): void => {
  for (const list of document.querySelectorAll('[role="tablist"]')) {
    const forYou = findTab(list, 'for-you');
    const following = findTab(list, 'following');
    if (!forYou || !following) continue;

    hide(forYou.closest<HTMLElement>('[role="presentation"]') ?? forYou);
    if (forYou.getAttribute('aria-selected') === 'true') following.click();
  }
};

const updateTimeline = (): void => {
  updateHomeTabs();
  removeAds();
  removeTrends();
};

export const observeMutations = (): MutationObserver => {
  const observer = new MutationObserver(updateTimeline);
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributeFilter: ['aria-selected'],
  });
  updateTimeline();
  return observer;
};
