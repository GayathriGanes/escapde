import 'dotenv/config'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import express, { type Express } from 'express'
import { EditorialChannel } from '@prisma/client'
import activityLogsRouter from './routes/activityLogs.js'
import authRouter from './routes/auth.js'
import customersRouter from './routes/customers.js'
import dashboardRouter from './routes/dashboard.js'
import destinationsRouter from './routes/destinations.js'
import { createEditorialAdminRouter } from './routes/editorialPosts.js'
import enquiriesRouter from './routes/enquiries.js'
import followUpsRouter from './routes/followUps.js'
import homepageDestinationsRouter from './routes/homepageDestinations.js'
import mediaRouter, { serveMediaFileHandler } from './routes/media.js'
import packagesRouter from './routes/packages.js'
import publicRouter from './routes/public.js'
import rolesRouter from './routes/roles.js'
import siteSettingsRouter from './routes/siteSettings.js'
import usersRouter from './routes/users.js'
import websiteContentRouter from './routes/websiteContent.js'

const app: Express = express()
const port = Number(process.env.PORT) || 5000

const allowedOrigins = [
  process.env.ADMIN_PORTAL_ORIGIN || 'http://localhost:5173',
  process.env.PUBLIC_WEBSITE_ORIGIN || 'http://localhost:3000',
].filter(Boolean)

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true)
        return
      }
      callback(new Error(`Origin ${origin} is not allowed by CORS`))
    },
    credentials: true,
  }),
)

app.use(cookieParser())
app.use(express.json({ limit: '65mb' }))

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

app.get('/uploads/:filename', serveMediaFileHandler)
app.use('/api/auth', authRouter)
app.use('/api/media', mediaRouter)
app.use('/api/destinations', destinationsRouter)
app.use('/api/homepage-destinations', homepageDestinationsRouter)
app.use('/api/packages', packagesRouter)
app.use('/api/enquiries', enquiriesRouter)
app.use('/api/follow-ups', followUpsRouter)
app.use('/api/customers', customersRouter)
app.use('/api/dashboard', dashboardRouter)
app.use('/api/activity-logs', activityLogsRouter)
app.use('/api/site-settings', siteSettingsRouter)
app.use('/api/website-content', websiteContentRouter)
app.use('/api/journals', createEditorialAdminRouter(EditorialChannel.JOURNAL))
app.use('/api/travelogram', createEditorialAdminRouter(EditorialChannel.TRAVELOGRAM))
app.use('/api/users', usersRouter)
app.use('/api/roles', rolesRouter)
app.use('/api/public', publicRouter)

if (process.env.NODE_ENV !== 'test') {
  app.listen(port, '0.0.0.0', () => {
    console.log(`[Escapde API] Listening on http://localhost:${port}`)
  })
}

export default app
