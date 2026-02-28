import type { UrlAnalyticsResponse } from '@url-shortener/contracts'
import {
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from 'chart.js'
import { Line } from 'react-chartjs-2'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend)

type ShortUrlAnalyticsChartProps = {
  analytics: UrlAnalyticsResponse
}

export function ShortUrlAnalyticsChart({ analytics }: ShortUrlAnalyticsChartProps) {
  const labels = analytics.series.map((point) => point.date.slice(5))
  const data = {
    labels,
    datasets: [
      {
        label: `Clicks (${analytics.range.timezone})`,
        data: analytics.series.map((point) => point.clicks),
        borderColor: '#0ea5e9',
        backgroundColor: 'rgba(14, 165, 233, 0.2)',
        borderWidth: 2,
        fill: true,
        tension: 0.2,
      },
    ],
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          precision: 0,
        },
      },
    },
    plugins: {
      legend: {
        display: true,
      },
      tooltip: {
        intersect: false,
        mode: 'index' as const,
      },
    },
  }

  return (
    <div className="h-64 w-full rounded-md border border-border bg-background p-3">
      <Line data={data} options={options} />
    </div>
  )
}
