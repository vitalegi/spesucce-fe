import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  DoughnutController,
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from 'chart.js'
import { readChartTheme } from './chartTheme'

/** Parti di Chart.js usate dai grafici (barre, linee, ciambella), registrate una volta: niente "chart.js/auto". */
Chart.register(
  ArcElement,
  DoughnutController,
  BarController,
  BarElement,
  LineController,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
)

// Testi e griglia dal tema (chiaro o scuro): senza, Chart.js userebbe grigi pensati per lo sfondo chiaro.
const theme = readChartTheme(document.documentElement)
Chart.defaults.color = theme.text
Chart.defaults.borderColor = theme.grid
Chart.defaults.elements.arc.borderColor = theme.slice
