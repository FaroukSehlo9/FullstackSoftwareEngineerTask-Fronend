import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { extractApiError, isHttpErrorHandled, markHttpErrorHandled } from '../api/api-error.util';
import { SUPPRESS_GLOBAL_ERROR_NOTIFICATION } from '../api/request-context';
import { NotificationService } from '../services/notification.service';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const notificationService = inject(NotificationService);
  const suppressNotification = req.context.get(SUPPRESS_GLOBAL_ERROR_NOTIFICATION);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (!suppressNotification && !isHttpErrorHandled(error)) {
        notificationService.error(extractApiError(error));
        markHttpErrorHandled(error);
      }

      return throwError(() => error);
    }),
  );
};
