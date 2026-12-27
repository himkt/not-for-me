import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { removeAds, removeTrends, updateHomeTabs, observeMutations } from '../src/timeline';

const homeTabs = `
  <div role="tablist">
    <button role="tab" data-pinned-timeline="for-you" aria-selected="true">
      <span aria-hidden="true">For you</span><span>For you</span>
    </button>
    <button role="tab" data-pinned-timeline="following" aria-selected="false">
      <span aria-hidden="true">Following</span><span>Following</span>
    </button>
    <button role="tab" aria-selected="false">Baseball</button>
  </div>
`;

describe('Not For Me Extension', () => {
  let observer: MutationObserver | undefined;

  beforeEach(() => {
    document.body.innerHTML = '';
  });

  afterEach(() => {
    observer?.disconnect();
    vi.restoreAllMocks();
  });

  it('switches from For you on an already rendered home page with duplicated labels', () => {
    document.body.innerHTML = homeTabs;
    const [forYou, following, custom] = document.querySelectorAll('button');
    const click = vi.spyOn(following, 'click');

    observer = observeMutations();

    expect(forYou.style.display).toBe('none');
    expect(click).toHaveBeenCalledTimes(1);
    expect(following.style.display).toBe('');
    expect(custom.style.display).toBe('');
  });

  it('preserves a selected custom timeline and switches when For you becomes active', async () => {
    document.body.innerHTML = homeTabs;
    const [forYou, following, custom] = document.querySelectorAll('button');
    forYou.setAttribute('aria-selected', 'false');
    custom.setAttribute('aria-selected', 'true');
    const click = vi.spyOn(following, 'click');

    observer = observeMutations();
    expect(click).not.toHaveBeenCalled();

    custom.setAttribute('aria-selected', 'false');
    forYou.setAttribute('aria-selected', 'true');
    await vi.waitFor(() => expect(click).toHaveBeenCalledTimes(1));
  });

  it('handles text-labelled tabs in presentation wrappers and respects the active Following tab', () => {
    document.body.innerHTML = `
      <div role="tablist">
        <div role="presentation"><div role="tab" aria-selected="false"> For You </div></div>
        <div role="presentation"><a role="tab" aria-selected="true">Following</a></div>
      </div>
    `;
    const click = vi.spyOn(document.querySelector('a')!, 'click');
    updateHomeTabs();
    expect(document.querySelector<HTMLElement>('[role="presentation"]')!.style.display).toBe('none');
    expect(click).not.toHaveBeenCalled();
  });

  it('only pairs tabs within the same list', () => {
    document.body.innerHTML = `
      <div role="tablist"><button role="tab" aria-selected="true">For you</button></div>
      <div role="tablist"><button role="tab">Following</button></div>
    `;
    const [forYou, following] = document.querySelectorAll('button');
    const click = vi.spyOn(following, 'click');
    updateHomeTabs();
    expect(forYou.style.display).toBe('');
    expect(click).not.toHaveBeenCalled();
  });

  it('filters newly inserted ads by the social label without hiding ordinary posts', async () => {
    observer = observeMutations();
    document.body.innerHTML = `
      <ul>
        <li data-index="0"><div role="article"><a id="one-social" href="/brand">Ad</a></div></li>
        <li data-index="1"><div role="article"><a id="two-social">Reposted</a><a>Ad</a></div></li>
        <li data-index="2"><div role="article"><span>Ad</span></div></li>
      </ul>
    `;
    const posts = document.querySelectorAll<HTMLElement>('[role="article"]');
    await vi.waitFor(() => expect(posts[0].style.display).toBe('none'));
    expect(posts[1].style.display).toBe('');
    expect(posts[2].style.display).toBe('');
    expect(document.querySelector('li')!.style.display).toBe('');
  });

  it('hides the entire trending panel while preserving its neighbours', () => {
    document.body.innerHTML = `
      <aside>
        <section><h2>Today’s News</h2></section>
        <section>
          <div><h2>What’s happening</h2></div>
          <div><section aria-labelledby="trends"><h2 id="trends">Trending now</h2></section></div>
          <a href="/explore">Show more</a>
        </section>
        <section><h2>Who to follow</h2></section>
      </aside>
    `;
    removeTrends();
    const panels = document.querySelectorAll<HTMLElement>('aside > section');
    expect(Array.from(panels, panel => panel.style.display)).toEqual(['', 'none', '']);
  });

  it('filters labelled trends and timeline cells only once', () => {
    document.body.innerHTML = `
      <div aria-label="Timeline: Trending now"></div>
      <div data-testid="cellInnerDiv"><span> Trends For You </span></div>
      <div data-testid="cellInnerDiv"><span>Another post</span></div>
    `;
    removeTrends();
    expect(Array.from(document.querySelectorAll('div'), el => el.style.display)).toEqual(['none', 'none', '']);
    observer = new MutationObserver(() => {});
    observer.observe(document.body, { subtree: true, attributes: true });
    removeTrends();
    expect(observer.takeRecords()).toHaveLength(0);
  });

  describe('removeAds', () => {
    it('should hide tracked ad posts while keeping ordinary posts and tracking-only cells visible', () => {
      document.body.innerHTML = `
        <div data-testid="cellInnerDiv">
          <div data-testid="placementTracking">
            <div data-testid="placementTracking"></div>
            <article data-testid="tweet"><button>Ad from example.com</button></article>
          </div>
        </div>
        <div data-testid="cellInnerDiv">
          <article data-testid="tweet"><span>ad</span></article>
        </div>
        <div data-testid="cellInnerDiv">
          <div data-testid="placementTracking"></div>
        </div>
      `;

      removeAds();

      const cells = document.querySelectorAll<HTMLElement>('[data-testid="cellInnerDiv"]');
      expect(Array.from(cells, (cell) => cell.style.display)).toEqual(['none', '', '']);
    });
  });
});
