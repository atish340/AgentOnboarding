const { expect } = require('@playwright/test');

exports.TrainingNvideosPage = class TrainingNvideosPage {
    constructor(page) {
        this.page = page;
        this.teamLink = page.locator('//a[@href="/trainings-videos"]');
        this.pageTitle = page.locator('//*[@class="inline-block mt-2 text-xl leading-normal font-bold text-black tracking-tight"]');
        this.selectCategoryDropdown = page.locator('//select[@class="select select-bordered w-[220px]"]');
        this.addVideoButton = page.locator('//button[@class="mr-4 btn btn-outline btn-primary"]');
        this.videoTitleInput = page.locator('//input[@placeholder="Enter Video Title"]');
        this.videoLinkInput = page.locator('//input[@placeholder="Enter Video Link"]');
        this.requiredCheckbox = page.locator('//input[@name="must_have"]');
        this.saveButton = page.locator('//button[@class="btn-primary-blue w-20 mt-2"]');
        this.switchToAgent = page.locator('//*[@class="tab pb-3 pl-[14px] capitalize border-b border-transparent"]');
        this.selectAgent = page.locator('//*[@class="select select-bordered w-[200px]"]');
        // semi-transparent loader shown over the list (and the Add Video button) while videos load
        this.listLoader = page.locator('div.absolute.bg-white.bg-opacity-60.z-10');

    }

    async navigateToTrainingNvideosPage() {
        await this.page.goto('https://qa.procasaonboard.com/trainings-videos', { waitUntil: 'domcontentloaded', timeout: 30000 });
        await expect(this.pageTitle).toHaveText('Manage Videos', { timeout: 15000 });
    }
    async addNewVideo({ category, title, link }) {
        // a selection made while the page is still loading gets reset (no Add Video button) — select again until it sticks
        await this.page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {});
        for (let attempt = 1; attempt <= 5; attempt++) {
            await this.selectCategoryDropdown.selectOption({ label: category });
            await this.waitForListLoaded();
            if (await this.addVideoButton.waitFor({ state: 'visible', timeout: 3000 }).then(() => true).catch(() => false)) break;
            console.log(`>>> Category "${category}" didn't stick (attempt ${attempt}) — selecting again`);
        }
        await this.addVideoButton.click();
        await this.videoTitleInput.fill(title);
        await this.videoLinkInput.fill(link);
        await this.requiredCheckbox.check();
        await this.saveButton.click();

        // stay on training videos page — navigate back if the app redirected away
        if (!this.page.url().includes('/trainings-videos')) {
            await this.page.goto('https://qa.procasaonboard.com/trainings-videos', { waitUntil: 'domcontentloaded', timeout: 30000 });
        }
        await this.page.waitForTimeout(1000);
    }
    async switchToAgentTab({ title, link }) {
        await this.switchToAgent.click();
        // Pick the first real agent (index 0 is the "Select Agent" placeholder) — avoids depending on one name
        await expect(this.selectAgent.locator('option')).not.toHaveCount(1, { timeout: 15000 });
        await this.selectAgent.selectOption({ index: 1 });
        await this.waitForListLoaded();
        await this.addVideoButton.click();
        await this.videoTitleInput.fill(title);
        await this.videoLinkInput.fill(link);
        await this.requiredCheckbox.check();
        await this.saveButton.click();
    }

    // The list loader can take well over 30s on slower runs (CI) as the video list grows
    async waitForListLoaded() {
        await this.page.waitForTimeout(500); // give the loader a moment to appear after the selection
        await expect(this.listLoader).toHaveCount(0, { timeout: 120000 });
    }

};