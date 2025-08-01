import { test, expect } from '@playwright/test'
import axios from 'axios'

// You'll need to set this in your environment or replace with your actual API key
const MAILSAC_API_KEY = process.env.MAILSAC_API_KEY || 'YOUR_MAILSAC_API_KEY'
const MAILSAC_API_BASE = 'https://mailsac.com/api'

// Helper function to generate a unique email address
function generateTempEmail(): string {
  const timestamp = Date.now()
  const random = Math.random().toString(36).substring(7)
  return `test-${timestamp}-${random}@mailsac.com`
}

// Helper function to wait for email and extract OTP code
async function waitForOTPEmail(email: string, maxAttempts = 10, delayMs = 3000): Promise<string | null> {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      // List messages for the email address
      const response = await axios.get(
        `${MAILSAC_API_BASE}/addresses/${email}/messages`,
        {
          headers: {
            'Mailsac-Key': MAILSAC_API_KEY
          }
        }
      )

      const messages = response.data
      
      if (messages && messages.length > 0) {
        // Get the first message (most recent)
        const messageId = messages[0]._id
        
        // Get the message text content
        const textResponse = await axios.get(
          `${MAILSAC_API_BASE}/text/${email}/${messageId}`,
          {
            headers: {
              'Mailsac-Key': MAILSAC_API_KEY
            }
          }
        )
        
        const messageText = textResponse.data
        
        // Extract 6-digit code from the message
        // This regex looks for a 6-digit number
        const otpMatch = messageText.match(/\b\d{6}\b/)
        
        if (otpMatch) {
          return otpMatch[0]
        }
      }
    } catch (error) {
      console.log(`Attempt ${attempt + 1}: No email yet, waiting...`)
    }
    
    // Wait before next attempt
    if (attempt < maxAttempts - 1) {
      await new Promise(resolve => setTimeout(resolve, delayMs))
    }
  }
  
  return null
}

// Helper function to clean up messages after test
async function cleanupInbox(email: string) {
  try {
    await axios.delete(
      `${MAILSAC_API_BASE}/addresses/${email}/messages`,
      {
        headers: {
          'Mailsac-Key': MAILSAC_API_KEY
        }
      }
    )
  } catch (error) {
    console.log('Failed to cleanup inbox:', error)
  }
}

test.describe('Login Flow with MailSac', () => {
  test('complete login flow with real OTP from MailSac', async ({ page }) => {
    // Skip this test if no API key is provided
    if (MAILSAC_API_KEY === 'YOUR_MAILSAC_API_KEY') {
      test.skip(true, 'MailSac API key not configured')
      return
    }

    // Generate a temporary email address
    const tempEmail = generateTempEmail()
    console.log('Using temporary email:', tempEmail)
    
    // Navigate to login page
    await page.goto('/')
    await expect(page.getByText('Login to AGARI')).toBeVisible()
    
    // Enter the temporary email
    const emailInput = page.getByPlaceholder('ernestjust@howard.udu')
    await emailInput.fill(tempEmail)
    
    // Click continue
    await page.getByRole('button', { name: 'Continue' }).click()
    
    // Wait for OTP screen
    await expect(page.locator('div.text-3xl.font-semibold').filter({ hasText: 'Enter login code' })).toBeVisible()
    await expect(page.getByText(`We sent a temporary login code to ${tempEmail}`)).toBeVisible()
    
    // Wait for the OTP email to arrive and extract the code
    console.log('Waiting for OTP email...')
    const otpCode = await waitForOTPEmail(tempEmail)
    
    if (!otpCode) {
      throw new Error('Failed to receive OTP code via email')
    }
    
    console.log('Received OTP code:', otpCode)
    
    // Enter the OTP code
    await page.locator('input[data-input-otp="true"]').focus()
    await page.keyboard.type(otpCode)
    
    // Wait for navigation to create account page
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
    
    // Clean up the inbox after test
    await cleanupInbox(tempEmail)
  })

  test('test OTP extraction with known email format', async ({ page }) => {
    // Skip this test if no API key is provided
    if (MAILSAC_API_KEY === 'YOUR_MAILSAC_API_KEY') {
      test.skip(true, 'MailSac API key not configured')
      return
    }

    // This is a unit test for the OTP extraction logic
    // You can modify this based on your actual email format
    const sampleEmailText = `
      Your AGARI login code
      
      Your login code is: 123456
      
      This code will expire in 10 minutes.
      
      If you didn't request this code, please ignore this email.
    `
    
    const otpMatch = sampleEmailText.match(/\b\d{6}\b/)
    expect(otpMatch).toBeTruthy()
    expect(otpMatch![0]).toBe('123456')
  })
})

// Additional test to demonstrate using a private MailSac address
test.describe('Login Flow with Private MailSac Address', () => {
  test('login with reserved private address', async ({ page }) => {
    // Skip this test if no API key is provided
    if (MAILSAC_API_KEY === 'YOUR_MAILSAC_API_KEY') {
      test.skip(true, 'MailSac API key not configured')
      return
    }

    // Generate a unique private address
    const privateEmail = generateTempEmail()
    
    try {
      // Reserve the private address
      await axios.post(
        `${MAILSAC_API_BASE}/addresses/${privateEmail}`,
        {
          info: 'Test address for Playwright tests',
          forward: '', // No forwarding
          enablews: false,
          webhook: '',
          webhookSlack: ''
        },
        {
          headers: {
            'Mailsac-Key': MAILSAC_API_KEY
          }
        }
      )
      
      console.log('Reserved private address:', privateEmail)
      
      // Navigate to login page
      await page.goto('/')
      await expect(page.getByText('Login to AGARI')).toBeVisible()
      
      // Enter the private email
      const emailInput = page.getByPlaceholder('ernestjust@howard.udu')
      await emailInput.fill(privateEmail)
      
      // Click continue
      await page.getByRole('button', { name: 'Continue' }).click()
      
      // Wait for OTP screen
      await expect(page.locator('div.text-3xl.font-semibold').filter({ hasText: 'Enter login code' })).toBeVisible()
      
      // Wait for the OTP email
      console.log('Waiting for OTP email to private address...')
      const otpCode = await waitForOTPEmail(privateEmail)
      
      if (!otpCode) {
        throw new Error('Failed to receive OTP code via email')
      }
      
      console.log('Received OTP code:', otpCode)
      
      // Enter the OTP code
      await page.locator('input[data-input-otp="true"]').focus()
      await page.keyboard.type(otpCode)
      
      // Continue with the rest of the flow...
      
    } finally {
      // Clean up: release the private address
      try {
        await axios.delete(
          `${MAILSAC_API_BASE}/addresses/${privateEmail}`,
          {
            headers: {
              'Mailsac-Key': MAILSAC_API_KEY
            }
          }
        )
        console.log('Released private address:', privateEmail)
      } catch (error) {
        console.log('Failed to release private address:', error)
      }
    }
  })
})
