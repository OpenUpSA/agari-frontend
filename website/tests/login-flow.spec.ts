import { test, expect } from '@playwright/test'

test.describe('Login Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Start at the login page
    await page.goto('/')
  })

  test('complete login flow with valid code', async ({ page }) => {
    // Verify we're on the login page
    await expect(page.getByText('Login to AGARI')).toBeVisible()
    
    // Enter email
    const emailInput = page.getByPlaceholder('ernestjust@howard.udu')
    await emailInput.fill('test@example.com')
    
    // Click continue
    await page.getByRole('button', { name: 'Continue' }).click()
    
    // Wait for OTP screen - using the div with the specific class
    await expect(page.locator('div.text-3xl.font-semibold').filter({ hasText: 'Enter login code' })).toBeVisible()
    await expect(page.getByText('We sent a temporary login code to test@example.com')).toBeVisible()
    
    // Enter valid OTP code - focus the OTP input
    await page.locator('input[data-input-otp="true"]').focus()
    await page.keyboard.type('123456')
    
    // Wait for navigation to create account page with timeout for API call
    await page.waitForURL('/create-account', { timeout: 10000 })
    await expect(page.getByText('Create an account')).toBeVisible()
    await expect(page.getByText('to join ACME Corp. Incorporated')).toBeVisible()
    
    // Fill in account details
    await page.getByText('Select...').click()
    await page.getByRole('option', { name: 'Dr' }).first().click()
    await page.getByPlaceholder('Your first name').fill('John')
    await page.getByPlaceholder('Your surname').fill('Doe')
    
    // Click Next
    await page.getByRole('button', { name: 'Next' }).click()
    
    // Wait for terms page
    await page.waitForURL('/create-account/terms')
    await expect(page.getByText('Terms & Conditions')).toBeVisible()
    await expect(page.getByText('To use AGARI you need to agree to the following governance terms.')).toBeVisible()
    
    // Accept terms
    await page.getByLabel('Accept governance terms').check()
    await page.getByLabel('Accept terms and conditions').check()
    
    // Click Done
    await page.getByRole('button', { name: 'Done' }).click()
    
    // Verify we land on welcome page
    await page.waitForURL('/welcome')
    await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible()
    
    // Verify success toast
    await expect(page.getByText('Account registered successfully.')).toBeVisible()
  })

  test('login flow with expired code', async ({ page }) => {
    // Enter email
    const emailInput = page.getByPlaceholder('ernestjust@howard.udu')
    await emailInput.fill('test@example.com')
    await page.getByRole('button', { name: 'Continue' }).click()
    
    // Wait for OTP screen
    await expect(page.locator('div.text-3xl.font-semibold').filter({ hasText: 'Enter login code' })).toBeVisible()
    
    // Enter expired OTP code - focus the OTP input
    await page.locator('input[data-input-otp="true"]').focus()
    await page.keyboard.type('000000')
    
    // Wait for expired code screen with increased timeout for API call
    await expect(page.locator('div.text-3xl.font-semibold').filter({ hasText: 'Code expired' })).toBeVisible({ timeout: 10000 })
    await expect(page.getByText(/Resend a temporary login code to/)).toBeVisible()
    
    // Wait for transition to complete before clicking
    await page.waitForTimeout(500)
    
    // Test resend functionality
    await page.getByRole('button', { name: 'Resend' }).click()
    
    // Wait for transition back to OTP screen
    await page.waitForTimeout(500)
    
    // Should go back to OTP screen
    await expect(page.locator('div.text-3xl.font-semibold').filter({ hasText: 'Enter login code' })).toBeVisible()
    await expect(page.getByText('We sent a temporary login code to test@example.com')).toBeVisible()
  })

  test('login flow with invalid code', async ({ page }) => {
    // Enter email
    const emailInput = page.getByPlaceholder('ernestjust@howard.udu')
    await emailInput.fill('test@example.com')
    await page.getByRole('button', { name: 'Continue' }).click()
    
    // Wait for OTP screen
    await expect(page.locator('div.text-3xl.font-semibold').filter({ hasText: 'Enter login code' })).toBeVisible()
    
    // Enter invalid OTP code - focus the OTP input
    await page.locator('input[data-input-otp="true"]').focus()
    await page.keyboard.type('999999')
    
    // Wait for invalid code screen with increased timeout for API call
    await expect(page.locator('div.text-3xl.font-semibold').filter({ hasText: 'Invalid code' })).toBeVisible({ timeout: 10000 })
    await expect(page.getByText(/Resend a temporary login code to/)).toBeVisible()
  })

  test('email validation', async ({ page }) => {
    const emailInput = page.getByPlaceholder('ernestjust@howard.udu')
    const continueButton = page.getByRole('button', { name: 'Continue' })
    
    // Button should be disabled initially
    await expect(continueButton).toBeDisabled()
    
    // Invalid email formats
    await emailInput.fill('invalid')
    await expect(continueButton).toBeDisabled()
    
    await emailInput.fill('invalid@')
    await expect(continueButton).toBeDisabled()
    
    await emailInput.fill('invalid@domain')
    await expect(continueButton).toBeDisabled()
    
    // Valid email format
    await emailInput.fill('valid@example.com')
    await expect(continueButton).toBeEnabled()
  })

  test('navigation between screens', async ({ page }) => {
    // Enter email and go to OTP screen
    await page.getByPlaceholder('ernestjust@howard.udu').fill('test@example.com')
    await page.getByRole('button', { name: 'Continue' }).click()
    
    // Wait for OTP screen
    await expect(page.locator('div.text-3xl.font-semibold').filter({ hasText: 'Enter login code' })).toBeVisible()
    
    // Click "Not you?" link - use first() to handle multiple matches
    await page.getByText('Not you?').first().click()
    
    // Should go back to email screen
    await expect(page.getByText('Login to AGARI')).toBeVisible()
    await expect(page.getByPlaceholder('ernestjust@howard.udu')).toBeVisible()
  })

  test('OTP input accepts only numeric values', async ({ page }) => {
    // Navigate to OTP screen
    await page.getByPlaceholder('ernestjust@howard.udu').fill('test@example.com')
    await page.getByRole('button', { name: 'Continue' }).click()
    
    // Wait for OTP screen
    await expect(page.locator('div.text-3xl.font-semibold').filter({ hasText: 'Enter login code' })).toBeVisible()
    
    // Focus the OTP input
    const otpInput = page.locator('input[data-input-otp="true"]')
    await otpInput.focus()
    
    // Try to enter non-numeric characters
    await page.keyboard.type('abc123')
    
    // Only numeric values should be accepted - the OTP input should have '123'
    await expect(otpInput).toHaveValue('123')
  })

  test('create account form validation', async ({ page }) => {
    // Navigate directly to create account page (simulating successful login)
    await page.goto('/create-account')
    
    const nextButton = page.getByRole('button', { name: 'Next' })
    
    // Button should be disabled initially
    await expect(nextButton).toBeDisabled()
    
    // Fill only title
    await page.getByText('Select...').click()
    await page.getByRole('option', { name: 'Mr' }).first().click()
    await expect(nextButton).toBeDisabled()
    
    // Fill title and first name
    await page.getByPlaceholder('Your first name').fill('John')
    await expect(nextButton).toBeDisabled()
    
    // Fill all fields
    await page.getByPlaceholder('Your surname').fill('Doe')
    await expect(nextButton).toBeEnabled()
  })

  test('terms and conditions checkboxes', async ({ page }) => {
    // Navigate directly to terms page
    await page.goto('/create-account/terms')
    
    const doneButton = page.getByRole('button', { name: 'Done' })
    
    // Button should be disabled initially
    await expect(doneButton).toBeDisabled()
    
    // Check only governance terms
    await page.getByLabel('Accept governance terms').check()
    await expect(doneButton).toBeDisabled()
    
    // Uncheck and check only terms and conditions
    await page.getByLabel('Accept governance terms').uncheck()
    await page.getByLabel('Accept terms and conditions').check()
    await expect(doneButton).toBeDisabled()
    
    // Check both
    await page.getByLabel('Accept governance terms').check()
    await expect(doneButton).toBeEnabled()
  })
})
